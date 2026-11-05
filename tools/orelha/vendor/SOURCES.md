# Fontes incorporadas ao Orelha

Este arquivo registra de onde vieram as ferramentas e skills mantidas neste repositório. As cópias locais evitam depender dos arquivos em Downloads ou de instalações globais.

| Fonte | Versão/identificação | SHA-256 do arquivo recebido | Uso local |
|---|---|---|---|
| `SKILL.md` (Grilling) | Fonte enviada pelo usuário; cópia textual sem alterações | `A146842ED93CA43D833550FA9ADF02E58CB63C83FEA9D4B4522995B82242D4E2` | `tools/orelha/skills/grilling/SKILL.md` |
| `superpowers-main.zip` | Superpowers 7.0.2 | `75032EF73F7605E1F923831A677D22DAAE963FD0BC6B26A89D805A62016A4AF5` | Skills e recursos em `tools/orelha/vendor/superpowers/`; licença e README originais preservados |
| `graphify-8.zip` | Graphify `graphifyy` 0.9.102 | `8BB7645EC8434BEAF4507D5C8A1416D7B91F29ABEABD356AEF2E5D50C0B9B759` | Pacote Python, metadados, lock e licenças em `tools/orelha/vendor/graphify/` |
| `harness-skills-main.zip` | Skills da plataforma comercial Harness.io | `D9756BEE50F8F667F2BF2EA5E2A8477168376AD1E46C90F54A54855FDF37B171` | Referência analisada; não instalada. Ela se destina a pipelines e integrações Harness.io, não ao fluxo local deste projeto. |

As licenças originais do Superpowers e do Graphify acompanham suas respectivas cópias. Não execute o instalador global do Graphify; o setup do Orelha mantém a ferramenta em um ambiente virtual ignorado dentro deste repositório.
