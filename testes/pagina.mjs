// Ajuda dos testes: lê a página e pega funções de dentro do <script> dela, sem navegador.
import { le } from '../ferramentas/montar.mjs';

export const html = le('index.html');

/** Uma ou mais funções do script da página, prontas pra chamar. `antes` declara o que elas usam de fora. */
export function funcoes(nomes, antes = '') {
  const codigo = nomes.map((n) => {
    const m = html.match(new RegExp(`^function ${n}\\([\\s\\S]*?^}$`, 'm'));
    if (!m) throw new Error(`não achei a função ${n} na página`);
    return m[0];
  });
  return new Function(`${antes}\n${codigo.join('\n')}\nreturn { ${nomes.join(', ')} };`)();
}

/** Tudo que está entre dois títulos de seção do script ("==== nome ===="), pronto pra chamar. */
export function secoes(primeira, ate, devolve, antes = '') {
  const i = html.indexOf(`/* ================= ${primeira}`), f = html.indexOf(`/* ================= ${ate}`, i);
  if (i < 0 || f < 0) throw new Error(`não achei a seção ${primeira}`);
  return new Function(`${antes}\n${html.slice(i, f)}\nreturn { ${devolve} };`)();
}
