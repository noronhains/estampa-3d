# Estampa 3D

Transforma um PNG, JPG ou SVG num STL bem fino, pra imprimir em 3D e prensar na camisa com ferro ou prensa térmica.

**Usar online:** https://noronhains.github.io/estampa-3d/

Tudo roda no seu navegador. A imagem não é enviada pra lugar nenhum: a própria página proíbe o navegador de falar com qualquer servidor (`Content-Security-Policy`, com `default-src 'none'`).

## Como usar

1. Abra a página e solte a imagem, cole com Ctrl+V ou escolha uma das **estampas prontas**.
2. Digite a largura em mm. A altura acompanha, e as margens vazias da imagem são cortadas.
3. Confira as camadas. O padrão é 0,20 mm de 1ª camada + 0,16 mm = **0,36 mm** (2 camadas).
4. Clique em **Gerar STL**.

No fatiador, use os mesmos valores em `First layer height` e `Layer height`. Assim a peça sai com um número exato de camadas.

## O que ele faz

- **Estampas prontas**: 15 desenhos feitos pra este site, que saem da mesa numa peça só. Cada um diz a partir de que tamanho todo traço tem uns 0,8 mm.
- **Nome em japonês**: você escreve um nome e ele vira katakana, pelo som, com a leitura ao lado pra conferir. Daí sai uma estampa, um chaveiro de duas cores ou um carimbo de duas peças. Detalhes [mais abaixo](#nome-em-japonês).
- **Como aplicar**: o guia de tecido, filamento, ferro e lavagem, com o link de cada fonte.
- **Uma cor**: imprime as partes escuras (traço preto em fundo branco), as partes claras ou tudo que não é transparente. O limiar é ajustável.
- **Várias cores**: separa as cores da imagem e gera um STL por cor, todos alinhados, num `.zip`. Clique numa cor pra pular, por exemplo o fundo. Se quiser, junta tudo num STL só.
- **Recortar**: escolha só um pedaço da imagem. Arraste o retângulo e puxe cantos e bordas; uma lupa mostra o pixel exato, e as setas ajustam 1 px (Shift: 10). O que atravessa a linha é cortado reto, exatamente ali.
- Pinta de vermelho na prévia o que é mais fino que o traço mínimo (0,4 mm por padrão), que talvez não saia na impressão.
- Remove pontinhos de sujeira e furinhos, engrossa traços finos e espelha o desenho.
- Avisa quando o desenho não cabe na mesa da impressora.

O STL sai como malha fechada, com o topo e a base planos.

## Dicas

- `Elephant foot compensation` = 0. Senão a 1ª camada encolhe e o traço fino some.
- `Wall generator` = Arachne ajuda nos traços finos.
- Pra aplicar: olhe o símbolo do ferro na etiqueta, use papel manteiga e teste antes num retalho. O passo a passo está em [Como aplicar](https://noronhains.github.io/estampa-3d/#aplicar).
- Várias cores: arraste todos os STLs juntos pro fatiador e responda **Yes** quando perguntar se é um objeto só com várias partes.

## Nome em japonês

A conta é toda da página: o nome não é enviado pra lugar nenhum. A escrita segue o som do português, e uma lista curta guarda os nomes que o costume escreve de outro jeito (Igor é イゴール). Quem já usa outra escrita corrige no campo do katakana, que também aceita hiragana.

- **Estampa**: abre na prévia de estampas, como qualquer SVG.
- **Chaveiro**: base de 2,0 mm e letras até 3,2 mm. Com camada de 0,2 mm, a troca de filamento é na altura de 2,0 mm. Também sai um STL por cor.
- **Carimbo**: a face vai em filamento flexível, impressa com as letras pra baixo, e o cabo em qualquer filamento duro. O STL da face já abre na posição certa. O texto lê normal visto de cima, porque quem espelha é virar a peça.

As peças foram conferidas no Creality Print 7 com o perfil da K1 Max: malha fechada e sem suporte. O carimbo ainda não foi impresso de verdade.

## Rodar localmente

É um arquivo só: baixe o `index.html` e abra no navegador.

## Mexer na página

O `index.html` leva tudo dentro, e o navegador só roda os scripts que estão assinados na `Content-Security-Policy`. Por isso, depois de mexer num `<script>`, nas estampas ou nas letras:

```
npm run montar   # embute as estampas e as letras, e refaz as assinaturas
npm test         # confere tudo (não precisa instalar nada)
```

Pra acrescentar uma estampa, ponha o SVG em `estampas/` e uma linha em `estampas/lista.json`: nome, quantas cores, menor tamanho em cm, e as cores do filamento e da camisa na prévia. O SVG precisa ter fundo transparente e só formas. Letra vira contorno.

## Créditos

Os kanji das estampas prontas são contornos da fonte [Yuji Boku](https://github.com/Kinutafontfactory/Yuji) (The Yuji Project Authors, licença SIL OFL 1.1). Os outros desenhos são próprios.

As letras do nome em japonês são contornos das fontes [Dela Gothic One](https://github.com/syakuzen/DelaGothic) (The Dela Gothic Project Authors) e Yuji Boku, as duas com licença SIL OFL 1.1, copiada em [fontes/OFL.txt](fontes/OFL.txt). O `ferramentas/letras.mjs` tira das fontes só as letras usadas e grava em `fontes/letras.json`.

Triangulação feita com [earcut](https://github.com/mapbox/earcut) (Mapbox, licença ISC), embutido no `index.html`.
