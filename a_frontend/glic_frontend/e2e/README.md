# Testes E2E (Playwright)

Fluxo coberto: **login → tela de vendas → registro de uma nova venda → visualização do comprovante**,
conferindo ao final que a venda apareceu na listagem.

## Como rodar

Requisitos: Node.js, Java 21 (`JAVA_HOME` configurado) e Google Chrome instalado.

```powershell
npm install
npx playwright install ffmpeg   # só na primeira vez: necessário para gravar o vídeo
npm run test:e2e
```

O Playwright sobe sozinho o backend (perfil `demo`: H2 em memória, com os dados iniciais) e o frontend.
Se eles já estiverem rodando nas portas 8080 e 5173, são reaproveitados.

## Evidências (`e2e/evidencias/`)

| Arquivo | Conteúdo |
|---|---|
| `dashboard.html` | KPIs da execução, duração por etapa, vídeo e galeria de prints |
| `relatorio/index.html` | Relatório do Playwright (`npm run test:e2e:relatorio`) |
| `videos/*.webm` | Gravação do fluxo completo |
| `prints/01..07-*.png` | Um print ao fim de cada etapa |
| `traces/*.zip` | Passo a passo navegável, gerado apenas quando o teste falha |
| `resultados.json` | Dados brutos usados no dashboard |

A pasta é recriada a cada execução e sempre reflete a última rodada.

## Estrutura

- `tests/fluxo-venda.spec.js`: o teste, dividido em etapas (`test.step`)
- `pages/`: Page Objects das telas (Login, Vendas, Nova venda)
- `servidor-backend.mjs`: sobe a API no perfil `demo` (H2) para o teste
- `reporter-evidencias.mjs`: organiza as evidências e gera o dashboard
