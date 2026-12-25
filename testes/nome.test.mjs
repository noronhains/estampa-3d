import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { le } from '../ferramentas/montar.mjs';
import { html, secoes } from './pagina.mjs';

const letras = JSON.parse(le('fontes/letras.json'));
const base = `const $ = () => ({ textContent: ${JSON.stringify(JSON.stringify(letras))} }); const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);`;
const { katakana, leitura, NOMES, SILABAS, SOZINHA } = secoes('nome em japonês: a escrita', 'nome em japonês: as letras', 'katakana, leitura, NOMES, SILABAS, SOZINHA');
const { emFila, emSelo, tinta, tintaDaFila, maiusculas, colunasPossiveis } = secoes('nome em japonês: a escrita', 'nome em japonês: a peça', 'emFila, emSelo, tinta, tintaDaFila, maiusculas, colunasPossiveis', base);

test('nome brasileiro vira katakana pelo som', () => {
  const certo = {
    Yasmin: 'ヤスミン', Igor: 'イゴール', Marina: 'マリーナ', João: 'ジョアン', Conceição: 'コンセイサン', Guilherme: 'ギリェルメ', Thiago: 'チアゴ', Beatriz: 'ベアトリス',
    Vitória: 'ヴィトリア', Luiz: 'ルイス', Rosângela: 'ロザンジェラ', Philippe: 'フィリペ', Jéssica: 'ジェシカ', Chico: 'シコ', Magalhães: 'マガリャインス', William: 'ウィリアン',
    'Ana Clara': 'アナ・クララ', 'João Pedro da Silva': 'ジョアン・ペドロ・ダ・シルヴァ', 'Jean-Luc': 'ジェアン・ルク', '': '', 123: '',
  };
  for (const [nome, jp] of Object.entries(certo)) assert.equal(katakana(nome), jp, nome);
});

test('a leitura ajuda quem não lê katakana a conferir', () => {
  const certo = { イゴール: 'i·gō·ru', マリーナ: 'ma·rī·na', ジェシカ: 'je·shi·ka', ギリェルメ: 'gi·rye·ru·me', チアゴ: 'chi·a·go', 'アナ・クララ': 'a·na ku·ra·ra', アレッサンドラ: 'a·res·san·do·ra', マックス: 'mak·ku·su', コンセイサン: 'kon·se·i·san', シャルロッテ: 'sha·ru·rot·te', マッチ: 'mat·chi', ティアゴ: 'ti·a·go', ヴィトール: 'vi·tō·ru', ファビオ: 'fa·bi·o', キョウコ: 'kyo·u·ko', ウィリアン: 'wi·ri·an' };
  for (const [jp, som] of Object.entries(certo)) assert.equal(leitura(jp), som, jp);
});

test('as duas fontes têm toda letra que a escrita pode usar', () => {
  const usa = new Set([...Object.values(SILABAS).join('').replaceAll(' ', ''), ...Object.values(SOZINHA).join(''), ...Object.values(NOMES).join(''), '・', 'ー']);
  for (const fonte of ['grossa', 'pincel']) for (const c of usa) assert.ok(letras[fonte].h[c]?.[1], `${fonte} sem ${c}`);
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÂÃÀÉÊÍÓÔÕÚÇ') assert.ok(letras.grossa.h[c], c);
});

test('em pé, o traço longo vira pra vertical e as letras descem em fila', () => {
  for (const fonte of ['grossa', 'pincel']) {
    const deitado = emFila('マリーナ', fonte, false), emPe = emFila('マリーナ', fonte, true);
    const largo = ([x0, y0, x1, y1]) => x1 - x0 > y1 - y0;
    assert.ok(largo(tinta(deitado.letras[2].g)) && !largo(tinta(emPe.letras[2].g)), fonte);
    const [x0, y0, x1, y1] = tintaDaFila(emPe);
    assert.ok(y1 - y0 > 3 * (x1 - x0) && x0 > -60 && x1 < 1060, `${fonte}: ${[x0, y0, x1, y1]}`);
    assert.ok(emPe.letras.every((l, i) => !i || l.y > emPe.letras[i - 1].y));
  }
});

test('no carimbo as colunas vão da direita pra esquerda e nada sai da moldura', () => {
  assert.deepEqual(colunasPossiveis('アナ・クララ').map((j) => j.map((c) => c.join('')).join('|')).slice(0, 2), ['アナ|クララ', 'アナ|クラ|ラ']);
  for (const jp of ['アナ', 'リ', 'マリーナ', 'アナ・クララ', 'ジョアン・ペドロ', 'コンセイサン', 'ヴァンデルレイ', 'アレッサンドラ']) for (const fonte of ['grossa', 'pincel']) for (const redondo of [true, false]) {
    const { letras: postas, colunas } = emSelo(jp, fonte, redondo, 0.035);
    assert.equal(postas.length, [...jp.replace('・', '')].length, jp);
    assert.equal(colunas.flat().join(''), jp.replace('・', ''));
    const meio = ({ g, x, kx }) => x + ((tinta(g)[0] + tinta(g)[2]) / 2) * kx;
    if (colunas.length > 1) assert.ok(meio(postas[0]) > meio(postas[colunas[0].length]), `${jp}: a 1ª coluna é a da direita`);
    for (const { g, x, y, kx, ky } of postas) {
      const [x0, y0, x1, y1] = tinta(g), cantos = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([a, b]) => [x + a * kx, y + b * ky]);
      for (const [a, b] of cantos) assert.ok(redondo ? Math.hypot(a, b) < 0.56 : Math.max(Math.abs(a), Math.abs(b)) < 0.501, `${jp} ${fonte} ${redondo ? 'redondo' : 'quadrado'}: ${a.toFixed(3)}, ${b.toFixed(3)}`);
    }
  }
});

test('o nome em letra comum perde só o acento que a fonte não tem', () => {
  assert.equal(maiusculas('João Müller Ñandú'), 'JOÃO MÜLLER ÑANDÚ');
  assert.equal(maiusculas('Zoë'), 'ZOE');
});

test('as letras estão na página e a licença das fontes vai junto', () => {
  assert.equal(html.match(/<script type="application\/json" id="dados-letras">([\s\S]*?)<\/script>/)[1], le('fontes/letras.json').trim());
  assert.ok(existsSync(new URL('../fontes/OFL.txt', import.meta.url)));
  const ofl = readFileSync(new URL('../fontes/OFL.txt', import.meta.url), 'utf8');
  for (const t of ['The Dela Gothic Project Authors', 'The Yuji Project Authors', 'SIL OPEN FONT LICENSE']) assert.ok(ofl.includes(t), t);
});

test('toda medida do carimbo tirada de outro lugar aponta pra fonte', () => {
  const dicas = html.match(/<div class="dicas" data-so="carimbo">[\s\S]*?<\/div>/)[0];
  assert.match(dicas, /60%[\s\S]*href="https:\/\/blog\.prusa3d\.com\/how-to-3d-print-stamps_108285\/"/);
});
