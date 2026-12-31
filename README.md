# TierLab

[Abra o editor](https://lucasapolinarioo.github.io/TierLab/) para criar uma tier list, pesquisar capas ou importar imagens e exportar o resultado em PNG.

## Executar localmente

Na raiz do repositório, inicie um servidor HTTP estático. Com Python 3, execute

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Acesse [localhost na porta 8000](http://localhost:8000/). Os módulos JavaScript precisam de HTTP ou HTTPS. O site funciona sem instalação de pacotes e sem compilação.

## Organização

| Caminho | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura da página e carregamento dos estilos e do módulo principal |
| `src/main.js` | Inicialização, restauração e atualização da tela |
| `src/state.js` | Lista atual e histórico de desfazer e refazer |
| `src/dom.js` | Elementos compartilhados, ícones e avisos |
| `src/components/` | Quadro, barra de ferramentas, diálogos, movimentação de itens, busca e exportação |
| `src/services/` | Provedores de busca, processamento de imagens e persistência no navegador |
| `src/data/` | Formatos, níveis, exemplo opcional e migração de listas antigas |
| `styles/` | Estilos base, editor, busca, diálogos e regras responsivas |
| `assets/` | Fontes, ícones, licenças e imagem usada para desenhar o exemplo e o destaque |

## Manutenção

- Listas novas começam vazias. A busca consulta fontes externas após a digitação. Se uma lista antiga referenciar sugestões removidas, o editor recupera as capas escolhidas a partir da versão anterior no GitHub e salva as imagens no navegador.
- A lista e as imagens importadas ficam no IndexedDB do navegador. O cookie `tierlab_list` identifica a lista atual. Não há sincronização entre dispositivos.
- As buscas externas dependem dos serviços em `src/services/providers.js`. A pesquisa da Eneba usa Jina Reader e o serviço de imagens do WordPress. Os arquivos enviados pelo usuário são processados localmente.
- As fontes Inter e Barlow e os ícones Lucide têm licenças próprias em `assets/`. As capas de terceiros pertencem aos respectivos titulares.

## Publicação

O GitHub Pages publica a raiz da branch `main`. Use caminhos relativos para preservar o funcionamento em `/TierLab/`. Antes de publicar, confira a restauração da lista, a movimentação de capas e a exportação em 2048 × 1512, 2048 × 2048 e 1080 × 1920.
