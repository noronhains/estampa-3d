import { test } from 'node:test';
import assert from 'node:assert/strict';
import { funcoes } from './pagina.mjs';

const nomes = ['mulberry32', 'cropPx', 'kmeansInicio', 'kmeans', 'kmeansPalette'];
const { kmeansPalette } = funcoes(nomes, 'const state = { crop: null };');

const VERMELHO = [197, 48, 43], CREME = [243, 226, 189], PRETO = [26, 26, 26], BORDA = [182, 133, 113];
/** Imagem de faixas: [cor, quantos pixels]. */
function imagem(faixas) {
  const px = faixas.flatMap(([c, n]) => Array.from({ length: n }, () => [...c, 255]));
  return { w: 200, h: px.length / 200, data: Uint8ClampedArray.from(px.flat()) };
}
const perto = (p, c) => Math.hypot(p.r - c[0], p.g - c[1], p.b - c[2]) < 20;

test('a paleta acha a cor pequena em vez de gastar uma vaga com a borda', () => {
  const erradas = [];
  for (let preto = 400; preto <= 2800; preto += 300) {
    for (let creme = 4000; creme <= 13000; creme += 1500) {
      const pal = kmeansPalette(imagem([[VERMELHO, 39800 - creme - preto], [CREME, creme], [PRETO, preto], [BORDA, 200]]), 3);
      if (![VERMELHO, CREME, PRETO].every((c) => pal.some((p) => perto(p, c)))) erradas.push(`preto ${preto}, creme ${creme}: ${pal.map((p) => [p.r, p.g, p.b]).join(' / ')}`);
    }
  }
  assert.deepEqual(erradas, []);
});

test('imagem com menos cores do que o pedido não inventa cor', () => {
  const pal = kmeansPalette(imagem([[VERMELHO, 10000], [PRETO, 10000]]), 5);
  assert.equal(pal.length, 2);
});

test('a paleta é sempre a mesma pra mesma imagem', () => {
  const src = imagem([[VERMELHO, 12000], [CREME, 6000], [PRETO, 2000]]);
  assert.deepEqual(kmeansPalette(src, 4), kmeansPalette(src, 4));
});
