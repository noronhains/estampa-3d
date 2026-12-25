import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { assinaturas, le, lista, montar } from '../ferramentas/montar.mjs';
import { html } from './pagina.mjs';

const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
const regra = (nome) => csp.split(';').map((r) => r.trim()).find((r) => r.startsWith(nome + ' '))?.slice(nome.length + 1);

test('a página está montada: rode "npm run montar" se este teste falhar', () => {
  assert.equal(montar(html), html);
});

test('só rodam os scripts da própria página, assinados', () => {
  assert.equal(regra('script-src'), assinaturas(html).join(' '));
  assert.equal(assinaturas(html).length, 2);
  assert.doesNotMatch(html, /<[^>]+\son[a-z]+="/i, 'evento dentro da marcação não roda com a CSP');
});

test('a imagem não tem como sair do navegador', () => {
  // default-src 'none' fecha a rede inteira; nada pode reabrir com um endereço de fora.
  assert.equal(regra('default-src'), "'none'");
  assert.equal(regra('form-action'), "'none'");
  assert.equal(regra('connect-src'), undefined);
  assert.doesNotMatch(csp, /https?:|\*/);
});

test('é um arquivo só: nada é carregado de fora', () => {
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+rel="stylesheet"|@import|<iframe/i);
  for (const [, u] of html.matchAll(/(?:src|srcset|url\()=?["'(]?(https?:[^"')\s]+)/g)) assert.fail(`carrega ${u}`);
});

test('cada estampa da lista tem seu arquivo, e cada arquivo está na lista', () => {
  const ids = lista().map((e) => e.id), arquivos = readdirSync(new URL('../estampas/', import.meta.url)).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
  assert.deepEqual([...ids].sort(), arquivos.sort());
  assert.equal(new Set(lista().map((e) => e.nome + (e.kanji ?? ''))).size, ids.length, 'nome repetido');
});

test('as estampas são seguras e batem com o que a lista diz', () => {
  for (const e of lista()) {
    const svg = le(`estampas/${e.id}.svg`);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 \d+ \d+">/, e.id);
    assert.doesNotMatch(svg, /<(script|foreignObject|image|use|text|style|a)\b|\son[a-z]+=|href=|url\((?!#)/i, `${e.id}: conteúdo que a página não aceita`);
    // Fora da máscara, as cores do desenho são as que viram STL.
    const cores = new Set([...svg.replace(/<mask[\s\S]*?<\/mask>/g, '').matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)].map((m) => m[1]));
    assert.equal(cores.size, e.cores, `${e.id}: ${[...cores]}`);
    assert.ok(cores.has(e.tinta), `${e.id}: a tinta da lista não está no desenho`);
    assert.match(e.camisa, /^#[0-9a-f]{6}$/);
    assert.ok(e.minimo >= 3 && e.minimo <= 10, e.id);
  }
});

test('a apresentação do link aponta pra uma imagem que existe', () => {
  const [, img] = html.match(/property="og:image" content="https:\/\/noronhains\.github\.io\/estampa-3d\/([^"]+)"/);
  assert.ok(existsSync(new URL(`../${img}`, import.meta.url)), img);
  assert.match(html, /<meta name="description" content="[^"]{60,200}">/);
});

test('toda temperatura do guia tem uma fonte por perto', () => {
  const guia = html.match(/<article class="guia">[\s\S]*?<\/article>/)[0];
  const secoes = guia.split('<h3>').slice(1);
  assert.equal(secoes.length, 5);
  for (const s of secoes) if (/\d+&nbsp;°C|segundos/.test(s)) assert.match(s, /href="https:/, s.slice(0, 40));
  for (const [tag] of guia.matchAll(/<a [^>]*href="https:[^>]*>/g)) assert.match(tag, /target="_blank" rel="noopener"/);
});
