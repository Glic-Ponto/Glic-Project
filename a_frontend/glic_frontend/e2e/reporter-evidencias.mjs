import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Reporter das evidências: copia vídeo e trace de cada teste para e2e/evidencias/ com nomes legíveis
 * e, ao final, gera resultados.json e dashboard.html com os KPIs da execução.
 */
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "evidencias");

const slug = texto => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const html = valor => String(valor).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
const segundos = ms => (ms / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s";

function contarVerificacoes(passos) {
  let total = 0, falhas = 0;
  for (const passo of passos) {
    if (passo.category === "expect") { total++; if (passo.error) falhas++; }
    const filhos = contarVerificacoes(passo.steps || []);
    total += filhos.total; falhas += filhos.falhas;
  }
  return { total, falhas };
}

export default class ReporterEvidencias {
  constructor() { this.testes = []; this.inicio = Date.now(); }

  onBegin(config) {
    this.projeto = config.projects[0]?.use || {};
  }

  onTestEnd(test, result) {
    const nome = slug(test.title);
    const copiar = (anexo, pasta, extensao) => {
      if (!anexo?.path || !fs.existsSync(anexo.path)) return null;
      const destino = path.join(RAIZ, pasta, `${nome}${extensao}`);
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.copyFileSync(anexo.path, destino);
      return path.relative(RAIZ, destino).replaceAll("\\", "/");
    };
    const video = copiar(result.attachments.find(a => a.name === "video"), "videos", ".webm");
    const trace = copiar(result.attachments.find(a => a.name === "trace"), "traces", ".zip");
    // Os prints numerados (ex.: "01-login-dashboard") são salvos pelo teste em evidencias/prints.
    const prints = result.attachments.filter(a => a.contentType === "image/png" && /^\d{2}-/.test(a.name))
      .map(a => ({ nome: a.name, arquivo: `prints/${a.name}.png` }))
      .filter(p => fs.existsSync(path.join(RAIZ, p.arquivo)));
    const etapas = result.steps.filter(p => p.category === "test.step").map(p => ({
      titulo: p.title,
      duracaoMs: p.duration,
      status: p.error ? "falhou" : "passou",
      verificacoes: contarVerificacoes(p.steps).total,
      erro: p.error?.message?.split("\n")[0] || null
    }));
    this.testes.push({
      titulo: test.title,
      arquivo: path.basename(test.location.file),
      status: result.status,
      duracaoMs: result.duration,
      tentativas: result.retry + 1,
      verificacoes: contarVerificacoes(result.steps),
      etapas, prints, video, trace,
      erro: result.error?.message?.split("\n")[0] || null
    });
  }

  onEnd(resultado) {
    const aprovados = this.testes.filter(t => t.status === "passed").length;
    const etapas = this.testes.flatMap(t => t.etapas);
    const resumo = {
      executadoEm: new Date(this.inicio).toISOString(),
      statusGeral: resultado.status,
      navegador: this.projeto.channel || "chromium",
      resolucao: this.projeto.viewport ? `${this.projeto.viewport.width}x${this.projeto.viewport.height}` : null,
      urlBase: this.projeto.baseURL,
      atrasoMs: this.projeto.launchOptions?.slowMo || 0,
      kpis: {
        testes: this.testes.length,
        aprovados,
        reprovados: this.testes.length - aprovados,
        taxaSucesso: this.testes.length ? Math.round((aprovados / this.testes.length) * 100) : 0,
        duracaoTotalMs: resultado.duration,
        etapas: etapas.length,
        etapasAprovadas: etapas.filter(e => e.status === "passou").length,
        verificacoes: this.testes.reduce((s, t) => s + t.verificacoes.total, 0),
        verificacoesComFalha: this.testes.reduce((s, t) => s + t.verificacoes.falhas, 0)
      },
      testes: this.testes
    };
    fs.mkdirSync(RAIZ, { recursive: true });
    fs.writeFileSync(path.join(RAIZ, "resultados.json"), JSON.stringify(resumo, null, 2));
    fs.writeFileSync(path.join(RAIZ, "dashboard.html"), montarDashboard(resumo));
    console.log(`\nEvidências em ${RAIZ}\n  dashboard.html · relatorio/index.html · prints/ · videos/ · traces/`);
  }
}

function montarDashboard(r) {
  const k = r.kpis;
  const aprovado = r.statusGeral === "passed";
  const data = new Date(r.executadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const etapas = r.testes.flatMap(t => t.etapas);
  const maior = Math.max(1, ...etapas.map(e => e.duracaoMs));
  const selo = ok => `<span class="selo ${ok ? "selo--ok" : "selo--erro"}"><span aria-hidden="true">${ok ? "✓" : "✕"}</span>${ok ? "Passou" : "Falhou"}</span>`;

  const barras = etapas.map((e, i) => `
      <div class="barra" tabindex="0" data-dica="${html(e.titulo)} · ${segundos(e.duracaoMs)} · ${e.verificacoes} verificações">
        <span class="barra__rotulo">${html(e.titulo)}</span>
        <span class="barra__trilho"><span class="barra__valor" style="--largura:${Math.max(1, (e.duracaoMs / maior) * 100).toFixed(1)}%"></span></span>
      </div>`).join("");

  const linhas = etapas.map(e => `
        <tr><td>${html(e.titulo)}</td><td>${selo(e.status === "passou")}</td><td class="num">${segundos(e.duracaoMs)}</td><td class="num">${e.verificacoes}</td></tr>`).join("");

  const prints = r.testes.flatMap(t => t.prints).map(p => `
      <figure><a href="${html(p.arquivo)}" target="_blank" rel="noopener"><img src="${html(p.arquivo)}" alt="Print da etapa ${html(p.nome)}" loading="lazy"></a><figcaption>${html(p.nome)}</figcaption></figure>`).join("");

  const testes = r.testes.map(t => `
      <article class="cartao">
        <header class="cartao__topo"><h3>${html(t.titulo)}</h3>${selo(t.status === "passed")}</header>
        <p class="sub">${html(t.arquivo)} · ${segundos(t.duracaoMs)} · ${t.verificacoes.total} verificações</p>
        ${t.erro ? `<p class="erro" role="alert">${html(t.erro)}</p>` : ""}
        ${t.video ? `<video controls preload="metadata" src="${html(t.video)}#t=1.5" aria-label="Vídeo do teste ${html(t.titulo)}"></video>` : ""}
        <p class="links">${t.video ? `<a href="${html(t.video)}">Baixar vídeo</a>` : ""}${t.trace ? ` · <a href="${html(t.trace)}">Trace (abrir em trace.playwright.dev)</a>` : ""} · <a href="relatorio/index.html">Relatório do Playwright</a></p>
      </article>`).join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dashboard E2E · Oficina DSom</title>
<style>
  :root { color-scheme: light; --fundo:#f4f4f5; --surface-1:#ffffff; --borda:#e4e4e7; --text-primary:#191919; --text-secondary:#666666; --series-1:#257de0; --ok:#006c10; --ok-fundo:#e7f6e9; --erro:#b42318; --erro-fundo:#fdecea; }
  @media (prefers-color-scheme: dark) { :root { color-scheme: dark; --fundo:#0f0f10; --surface-1:#191919; --borda:#2e2e30; --text-primary:#efefef; --text-secondary:#9c9c9c; --series-1:#338ced; --ok:#5fd37a; --ok-fundo:#12301a; --erro:#ff8a80; --erro-fundo:#3a1513; } }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.5 system-ui, "Segoe UI", Roboto, sans-serif; background: var(--fundo); color: var(--text-primary); }
  main { max-width: 1120px; margin: 0 auto; padding: 32px 20px 56px; display: grid; gap: 24px; }
  h1 { font-size: 26px; margin: 0; } h2 { font-size: 18px; margin: 0 0 4px; } h3 { font-size: 16px; margin: 0; }
  .sub { color: var(--text-secondary); margin: 0; }
  .topo { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .cartao { background: var(--surface-1); border: 1px solid var(--borda); border-radius: 12px; padding: 20px; }
  .cartao__topo { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 4px; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 16px; }
  .kpi { background: var(--surface-1); border: 1px solid var(--borda); border-radius: 12px; padding: 16px 18px; }
  .kpi span { color: var(--text-secondary); font-size: 13px; } .kpi strong { display: block; font-size: 30px; line-height: 1.2; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .kpi small { color: var(--text-secondary); }
  .selo { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border-radius: 999px; font-size: 13px; font-weight: 600; white-space: nowrap; }
  .selo--ok { color: var(--ok); background: var(--ok-fundo); } .selo--erro { color: var(--erro); background: var(--erro-fundo); }
  .grafico { display: grid; gap: 10px; margin-top: 16px; position: relative; }
  .barra { display: grid; grid-template-columns: minmax(150px, 280px) 1fr; align-items: center; gap: 12px; padding: 4px 0; outline-offset: 2px; }
  .barra__rotulo { font-size: 14px; }
  .barra__trilho { height: 16px; border-bottom: 1px solid var(--borda); }
  .barra__valor { display: block; height: 14px; width: var(--largura); background: var(--series-1); border-radius: 0 4px 4px 0; }
  .barra:hover .barra__valor, .barra:focus .barra__valor { filter: brightness(1.12); }
  .dica { position: fixed; pointer-events: none; background: var(--text-primary); color: var(--surface-1); font-size: 13px; padding: 6px 10px; border-radius: 6px; opacity: 0; transition: opacity .1s; z-index: 5; }
  details { margin-top: 12px; } summary { cursor: pointer; color: var(--text-secondary); }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 14px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--borda); } th { color: var(--text-secondary); font-weight: 600; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .galeria { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; margin-top: 12px; }
  figure { margin: 0; } figure img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; object-position: top; border: 1px solid var(--borda); border-radius: 8px; display: block; }
  figcaption { font-size: 13px; color: var(--text-secondary); margin-top: 6px; }
  video { width: 100%; border-radius: 8px; border: 1px solid var(--borda); margin-top: 12px; background: #000; }
  .links { margin: 10px 0 0; font-size: 14px; } a { color: var(--series-1); }
  .erro { color: var(--erro); background: var(--erro-fundo); padding: 8px 12px; border-radius: 8px; }
</style>
</head>
<body>
<main>
  <header class="topo">
    <div>
      <h1>Testes E2E · Fluxo de venda</h1>
      <p class="sub">Login → tela de vendas → nova venda → comprovante · executado em ${html(data)} · ${html(r.navegador)} ${html(r.resolucao || "")}</p>
    </div>
    ${selo(aprovado)}
  </header>

  <section class="kpis" aria-label="Indicadores da execução">
    <div class="kpi"><span>Taxa de sucesso</span><strong>${k.taxaSucesso}%</strong><small>${k.aprovados} de ${k.testes} teste(s) aprovados</small></div>
    <div class="kpi"><span>Etapas do fluxo</span><strong>${k.etapasAprovadas}/${k.etapas}</strong><small>concluídas sem falha</small></div>
    <div class="kpi"><span>Verificações</span><strong>${k.verificacoes - k.verificacoesComFalha}/${k.verificacoes}</strong><small>asserções aprovadas</small></div>
    <div class="kpi"><span>Duração total</span><strong>${segundos(k.duracaoTotalMs)}</strong><small>incluindo início do navegador</small></div>
  </section>

  <section class="cartao" aria-labelledby="titulo-duracao">
    <h2 id="titulo-duracao">Duração por etapa</h2>
    <p class="sub">Tempo de cada etapa do fluxo, em segundos ${r.atrasoMs ? `(inclui o atraso de ${r.atrasoMs} ms por ação usado para deixar o vídeo legível)` : ""}.</p>
    <div class="grafico" role="img" aria-label="Gráfico de barras com a duração de cada etapa; os valores estão na tabela abaixo.">${barras}
    </div>
    <details open>
      <summary>Tabela das etapas</summary>
      <table>
        <thead><tr><th>Etapa</th><th>Status</th><th class="num">Duração</th><th class="num">Verificações</th></tr></thead>
        <tbody>${linhas}
        </tbody>
      </table>
    </details>
  </section>

  <section aria-labelledby="titulo-video">
    <h2 id="titulo-video">Vídeo da execução</h2>${testes}
  </section>

  <section class="cartao" aria-labelledby="titulo-prints">
    <h2 id="titulo-prints">Prints das etapas</h2>
    <p class="sub">Clique em um print para abrir em tamanho real.</p>
    <div class="galeria">${prints}
    </div>
  </section>
</main>
<div class="dica" role="tooltip" id="dica"></div>
<script>
  const dica = document.getElementById("dica");
  const mostrar = (alvo, x, y) => { dica.textContent = alvo.dataset.dica; dica.style.left = (x + 14) + "px"; dica.style.top = (y + 14) + "px"; dica.style.opacity = 1; };
  document.querySelectorAll(".barra").forEach(barra => {
    barra.addEventListener("mousemove", e => mostrar(barra, e.clientX, e.clientY));
    barra.addEventListener("mouseleave", () => dica.style.opacity = 0);
    barra.addEventListener("focus", () => { const r = barra.getBoundingClientRect(); mostrar(barra, r.left + 200, r.top); });
    barra.addEventListener("blur", () => dica.style.opacity = 0);
  });
</script>
</body>
</html>`;
}
