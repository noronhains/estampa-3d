// Tira das fontes livres só as letras que a tela "Nome em japonês" usa e grava fontes/letras.json.
// Só precisa rodar de novo se mudar de fonte ou de letra. A página não carrega fonte nenhuma.
//   npm i --no-save opentype.js @fontsource/yuji-boku
//   node ferramentas/letras.mjs caminho/DelaGothicOne-Regular.ttf node_modules/@fontsource/yuji-boku
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [, , ttf, pasta] = process.argv;
if (!pasta) { console.error('Uso: node ferramentas/letras.mjs DelaGothicOne-Regular.ttf pasta/do/yuji-boku'); process.exit(1); }
const opentype = createRequire(join(process.cwd(), 'x.js'))('opentype.js');
const abre = (arq) => { const b = readFileSync(arq); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

const KATAKANA = [...'ァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロヮワヰヱヲンヴヵヶー・'];
const LATINAS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÀÂÃÉÊÍÓÔÕÚÜÇÑ0123456789-\'&'];
const COM_MARCA = new Set([...'ガギグゲゴザジズゼゾダヂヅデドバパビピブプベペボポヴ']); // dakuten e handakuten

// A forma que a letra ganha na escrita vertical (tabela "vert" da fonte).
function vertical(f, g) {
  const t = f.tables.gsub;
  for (const ft of t?.features.filter((x) => x.tag === 'vert') ?? []) {
    for (const li of ft.feature.lookupListIndexes) {
      for (let st of t.lookups[li].subtables) {
        st = st.extension ?? st;
        const cov = st.coverage;
        let i = -1;
        if (cov?.format === 1) i = cov.glyphs.indexOf(g);
        else for (const r of cov?.ranges ?? []) if (g >= r.start && g <= r.end) i = r.index + g - r.start;
        if (i < 0) continue;
        if (st.substFormat === 1) return g + st.deltaGlyphId;
        if (st.substFormat === 2) return st.substitute[i];
      }
    }
  }
  return g;
}

// Contornos em mil unidades por letra, y pra baixo, com a linha de base em 0.
function contornos(f, g) {
  const lista = [];
  for (const c of f.glyphs.get(g).getPath(0, 0, 1000).commands) {
    const n = (v) => Math.round(v);
    if (c.type === 'M') lista.push([['M', n(c.x), n(c.y)]]);
    else if (c.type === 'L') lista.at(-1).push(['L', n(c.x), n(c.y)]);
    else if (c.type === 'Q') lista.at(-1).push(['Q', n(c.x1), n(c.y1), n(c.x), n(c.y)]);
    else if (c.type === 'C') lista.at(-1).push(['C', n(c.x1), n(c.y1), n(c.x2), n(c.y2), n(c.x), n(c.y)]);
  }
  return lista;
}
const texto = (lista) => lista.map((ct) => {
  let x = 0, y = 0, s = '';
  for (const [op, ...v] of ct) {
    const fim = v.slice(-2);
    if (op === 'L' && fim[0] === x && fim[1] === y) continue;
    const num = op === 'M' ? v : v.map((k, i) => k - (i % 2 ? y : x));
    s += (op === 'M' ? 'M' : op.toLowerCase()) + num.map((k, i) => (i && k >= 0 ? ' ' : '') + k).join('');
    [x, y] = fim;
  }
  return s + 'z';
}).join('');

const caixa = (ct) => { const xs = ct.map((c) => c.at(-2)), ys = ct.map((c) => c.at(-1)); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
// Os dois risquinhos (ou a bolinha) ficam à parte: num chaveiro eles sobem um pouco, senão o bico junta com a letra.
function separa(c, lista) {
  if (!COM_MARCA.has(c)) return [lista, []];
  // São os dois contornos pequenos mais à direita; na bolinha, o de fora e o de dentro.
  // Em algumas letras a fonte já desenha a marca colada na letra (ザ, バ): aí não há o que separar.
  const pequenos = lista.map((ct) => [ct, caixa(ct)]).filter(([, [x0, y0, x1, y1]]) => Math.max(x1 - x0, y1 - y0) < 290);
  const marca = pequenos.sort(([, a], [, b]) => b[0] + b[2] - a[0] - a[2]).slice(0, 2);
  const [a, b] = marca.map(([, k]) => k);
  if (!b || b[0] + b[2] < 1200 || Math.abs(a[1] + a[3] - b[1] - b[3]) > 200) return [lista, []];
  const so = marca.map(([ct]) => ct);
  return [lista.filter((ct) => !so.includes(ct)), lista.filter((ct) => so.includes(ct))];
}

function tira(achaFonte, latinas) {
  const h = {}, v = {};
  for (const c of [...KATAKANA, ...latinas]) {
    const f = achaFonte(c), g = f.charToGlyphIndex(c);
    if (!g) throw new Error(`a fonte não tem ${c}`);
    const poe = (alvo, gl) => { const [corpo, marca] = separa(c, contornos(f, gl)); alvo[c] = [Math.round((f.glyphs.get(gl).advanceWidth * 1000) / f.unitsPerEm), texto(corpo), ...(marca.length ? [texto(marca)] : [])]; };
    poe(h, g);
    const gv = vertical(f, g);
    if (gv !== g) poe(v, gv);
  }
  return { h, v };
}

const dela = abre(ttf);
const css = readFileSync(join(pasta, '400.css'), 'utf8');
const partes = [...css.matchAll(/url\(\.\/files\/([^)]+\.woff)\)[\s\S]*?unicode-range: ([^;]+);/g)].map(([, arq, r]) => ({ arq, r: r.split(',').map((x) => x.trim().slice(2).split('-').map((k) => parseInt(k, 16))) }));
const abertas = {};
const yuji = (c) => {
  const u = c.codePointAt(0), p = partes.find(({ r }) => r.some(([i, j = i]) => u >= i && u <= j));
  return (abertas[p.arq] ??= abre(join(pasta, 'files', p.arq)));
};
const dados = { grossa: tira(() => dela, LATINAS), pincel: tira(yuji, []) };
writeFileSync(new URL('../fontes/letras.json', import.meta.url), JSON.stringify(dados));
for (const [n, d] of Object.entries(dados)) console.log(n, Object.keys(d.h).length, 'letras;', Object.keys(d.v).join(''), 'mudam na vertical;', Object.entries(d.h).filter(([, g]) => g[2]).map(([c]) => c).join(''), 'com marca solta;', JSON.stringify(d).length, 'bytes');
