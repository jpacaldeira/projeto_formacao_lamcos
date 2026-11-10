# fflate

## Bibliotecas do leitor com retomada

PDF.js `6.5.438` (Mozilla), epub.js `0.3.93` (Futurepress) e JSZip `3.10.2` foram
obtidos dos respectivos pacotes no registro npm. As distribuições minificadas,
worker, fontes, CMaps e WASM necessários são servidos localmente, sem CDN.
Versões e SHA-256 dos 208 arquivos estão em `reader-libraries.json`.
Licenças: `pdfjs-LICENSE.txt`, `epub-LICENSE.txt`, `jszip-LICENSE.md` e os arquivos
de licença dos assets PDF nas respectivas pastas. Os arquivos de terceiros não
foram editados; as regras de renderização/proteção ficam em `reader-engine.js`.

## fflate

Distribuição UMD de **fflate 0.8.2**, obtida de `fflate@0.8.2` no registro npm. Nenhuma CDN é usada em execução.

- Fonte oficial: https://github.com/101arrowz/fflate
- Arquivo original: `package/umd/index.js` no pacote npm.
- SHA-256 do JavaScript: `c3b34f2e9f5e74d4d7d64e01cac7a0c01954c6c406414d42185c7b53d6875ddf`.
- Licença MIT em `fflate-LICENSE.txt`.

Usada somente para descompactar os XMLs e capítulos de texto do EPUB. O leitor aplica limites de tamanho e renderiza apenas texto, sem inserir HTML do livro na página.
