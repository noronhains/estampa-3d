// Monta o index.html: embute as estampas de estampas/, as letras de fontes/ e refaz a assinatura dos scripts.
// Uso: npm run montar  (depois de mexer em estampas/, em fontes/ ou em qualquer <script> da página)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const raiz = new URL('../', import.meta.url);
// O navegador lê a página com quebras de linha simples, então a assinatura também é feita assim.
export const le = (arquivo) => readFileSync(new URL(arquivo, raiz), 'utf8').replace(/\r\n/g, '\n');

export const lista = () => JSON.parse(le('estampas/lista.json'));
const dados = () => JSON.stringify(lista().map((e) => ({ ...e, svg: le(`estampas/${e.id}.svg`).trim() }))).replace(/</g, '\\u003c');

/** A assinatura (CSP) de cada script que o navegador executa. Bloco de dados não conta. */
export const assinaturas = (html) => [...html.matchAll(/<script(?: type="([^"]+)"[^>]*)?>([\s\S]*?)<\/script>/g)]
  .filter(([, tipo]) => !tipo)
  .map(([, , texto]) => `'sha256-${createHash('sha256').update(texto).digest('base64')}'`);

export function montar(html) {
  const poe = (texto, id, conteudo) => texto.replace(new RegExp(`(<script type="application/json" id="${id}">)[\\s\\S]*?(</script>)`), (_, abre, fecha) => abre + conteudo + fecha);
  const comDados = poe(poe(html, 'dados-prontas', dados()), 'dados-letras', le('fontes/letras.json').trim());
  return comDados.replace(/script-src [^;"]*/, () => 'script-src ' + assinaturas(comDados).join(' '));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const antes = le('index.html'), depois = montar(antes);
  if (antes === depois) console.log('index.html já estava em dia.');
  else { writeFileSync(new URL('index.html', raiz), depois); console.log(`index.html refeito: ${lista().length} estampas, ${assinaturas(depois).length} scripts assinados.`); }
}
