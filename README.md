# Projeto de Computação Gráfica — WebGPU

Projeto desenvolvido para a disciplina de Computação Gráfica da Universidade Federal Fluminense (UFF), com o objetivo de explorar técnicas de modelagem e renderização tridimensional utilizando WebGPU.

A cena é composta por um coelho de Stanford, uma mesa gerada pelo algoritmo Marching Cubes e um chão texturizado.

## Técnicas utilizadas
- Modelagem implícita e Marching Cubes.
- Estrutura Half-Edge.
- Iluminação Phong.
- Câmera em perspectiva.
- Texturização.

## Requisitos
- **Chrome ou Edge 113+:** 
O WebGPU ainda não está disponível em Firefox nem em Safari.
- Visual Studio Code com a extensão **Live Server**.

### Como executar
1. Abra a pasta do projeto no Visual Studio Code.
2. Execute o arquivo `main.html` utilizando a extensão Live Server (Clique com o botão direito em `main.html` → **Open with Live Server**).
3. A cena abre no navegador, em `http://127.0.0.1:5500/main.html`.

> **É necessário usar o Live Server:** 
>Abrir o `main.html` por duplo clique não funciona: a aplicação carrega arquivos (`bun_zipper.ply` e a textura) e usa módulos JavaScript, e o navegador bloqueia as duas coisas quando a página é aberta diretamente do disco, sem servidor.

>**OBS:** A primeira carga leva alguns segundos: a estrutura half-edge do coelho (35.947 vértices, 69.451 faces, 208.353 semi-arestas) e a malha da mesa por marching cubes são construídas uma única vez, durante a inicialização.

### Controles
- **Roda do mouse:** aproxima e afasta a câmera.
- **Arrastar com o botão esquerdo do mouse:** gira a câmera em volta da cena.

## Decisões de projeto

1. **O `struct Uniforms` é declarado num único arquivo:** Os exemplos do curso repetem a declaração do `struct Uniforms` dentro de cada arquivo de shader. Aqui ela fica em `src/uniforms.js`, que exporta a tabela de offsets, o struct em WGSL e a função que escreve o buffer, e é importada pelos quatro shaders. O motivo: o bloco é compartilhado por quatro shaders escritos por três pessoas. Uma divergência entre cópias quebraria a cena **sem gerar erro algum**, porque a GPU apenas reinterpretaria os bytes no offset trocado.

2. **`lib/half-edge.js` é o original do curso, mantido sem alteração:** Nenhum arquivo o importa: ele está no repositório para comparação com `src/geometry/half-edge.js`, que é a versão usada pela aplicação. Nesta foram implementados o método `estrela(v)` (que estava vazio no original) e a reescrita de `computeNormals()` para percorrer os vértices através da estrutura. Já `lib/webgpu.js` e `lib/utils.js` são usados como estão nos originais do curso.

3. **A tabela de 256 casos do marching cubes da mesa:** A `TRI_TABLE`, em `src/scene/marching-cubes-tables.js`, é a tabela canônica do algoritmo (Lorensen & Cline), na forma `CASESCLASSIC` do scikit-image (licença BSD-3-Clause), creditada no próprio arquivo. A implementação do algoritmo é do grupo: amostragem da grade, cálculo do índice de célula, identificação das arestas cortadas, interpolação linear, montagem dos triângulos e cálculo das normais pelo gradiente analítico de `F`.

### Limitações conhecidas

- **Textura do chão sem mipmaps:** A `createTextureFromImage` da `lib/` do curso não gera a
  pirâmide de mipmaps. Com `minFilter: 'linear'` e sem mipmap, um pixel da tela que cobre muitos elementos de textura precisa escolher apenas um, o que produz cintilação (*aliasing*) nas partes distantes do chão, em ângulo raso.
- **Raio do topo e da base da mesa:** A malha gerada alcança 1,3416 em vez de 1,4. Em `y = 1.6` a função implícita vale exatamente zero em todo o disco de raio 1,4, e nunca negativo. Então, com  a convenção "interior = `F < 0`", nenhum ponto daquele plano é classificado como interior. O raio converge para 1,4 conforme a resolução em y aumenta.
- **Sem sombras, reflexões ou iluminação global:** Conforme o enunciado determina.

## Créditos e fontes

- **Códigos base do curso:** https://github.com/mlage/curso-cg do professor Marcos Lage (IC/UFF). `lib/webgpu.js` e `lib/utils.js` são usados sem alteração; `lib/half-edge.js` é o original mantido para comparação.
- **Stanford Bunny:** `assets/bun_zipper.ply`, malha reconstruída do *Stanford 3D Scanning
  Repository*, Stanford Computer Graphics Laboratory (https://graphics.stanford.edu/data/3Dscanrep/).
- **Textura do chão:** `assets/Tiles074_1K-JPG_Color.jpg`, do pacote 1K-JPG de *Tiles074* no
  ambientCG (https://ambientcg.com/view?id=Tiles074).
- **Tabela de casos do marching cubes:** tabela canônica de Lorensen & Cline, na forma
  `CASESCLASSIC` do scikit-image (BSD-3-Clause).

## Autoria
Em ordem alfabética:
- Bruna Luiza dos Santos
- Gabriella Pompeu Domingos Nunes
- Gyselle Regina Goncalves de Mello

### Informações

- **Disciplina:** Computação Gráfica
- **Professor:** Marcos de Oliveira Lage Ferreira
- **Curso:** Ciência da Computação - UFF (Universidade Federal Fluminense)
- **Período:** 2026.2