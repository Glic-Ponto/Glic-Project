import { api, dados } from "../../../api/api";
import { formasPagamento, maximoParcelas } from "../../../constants/vendas";
import { calcularParcelas, moeda } from "./parcelamento";

/*
 * Vendas, orçamentos e rascunhos: tudo é gravado e lido no backend (/vendas).
 * A tela trabalha com o formato abaixo; as funções vendaDaApi e corpoDaVenda fazem a conversão.
 *   { id, numero, status: "finalizada" | "orcamento" | "rascunho", data, usuarioId, usuarioNome,
 *     cliente: { nome, telefone } | null, veiculo: { modelo, tipo, ano, cor, placa } | null,
 *     itens: [{ id, tipo: "produto" | "servico", produtoId, codigo, nome, categoria, unidade, detalhe,
 *               quantidade, preco, total, servico }],
 *     subtotal, desconto, total, observacao,
 *     pagamento: { forma, rotulo, confirmado, parcelas, comJuros, valorParcela, totalCobrado, pagoEm } | null }
 * Venda com pagamento pendente: status "finalizada" e pagamento.confirmado === false
 * (no backend, status "aguardando_pagamento").
 */

const PERFIS_VENDA = ["FUNCIONARIO", "GERENTE", "ADMIN"];

const centavos = valor => Math.round(Number(valor) * 100);
const reais = valor => centavos(valor) / 100;
const texto = (valor, limite = 80) => (typeof valor === "string" ? valor.trim().slice(0, limite) : "");
const pad = id => String(id).padStart(4, "0");
const novoCodigo = () => globalThis.crypto.randomUUID();

export const podeVender = usuario => PERFIS_VENDA.includes(usuario?.perfil);
function validarUsuario(usuario) {
  if (!usuario?.id || !podeVender(usuario)) throw new Error("Somente funcionários e gestores podem registrar vendas.");
}

function semAcento(valor) {
  return String(valor || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
}
// Código exibido no catálogo, ex.: "PEL-001" (prefixo da categoria + número do produto).
export function codigoProduto(produto) {
  const prefixo = (semAcento(produto?.categoria).replace(/[^a-z]/gi, "").slice(0, 3) || "PRD").toUpperCase();
  const numero = String(produto?.id ?? "").replace(/\D/g, "") || "0";
  return prefixo + "-" + numero.padStart(3, "0").slice(-3);
}

export function textoPagamento(pagamento) {
  if (!pagamento) return "Não informado";
  if (pagamento.confirmado === false) return (pagamento.forma === "CREDITO" ? "Crédito " + pagamento.parcelas + "x" : pagamento.rotulo || "Pagamento") + " · Aguardando pagamento";
  if (pagamento.forma === "CREDITO") return "Crédito · " + pagamento.parcelas + "x de " + moeda(pagamento.valorParcela) + (pagamento.comJuros ? " (com juros)" : " sem juros");
  if (pagamento.forma === "DINHEIRO") return "Dinheiro · Pagamento à vista";
  if (pagamento.forma === "PIX") return "Pix · Pagamento à vista";
  if (pagamento.forma === "DEBITO") return "Débito · Pagamento à vista";
  return pagamento.rotulo || "Não informado";
}

// ---------- Conversão API -> tela ----------

function itemDaApi(item) {
  const base = { id: "item-" + item.id, quantidade: Number(item.quantidade), preco: Number(item.precoUnitario), total: Number(item.subtotal) };
  if (String(item.tipo || "").toLowerCase() === "servico") {
    return { ...base, tipo: "servico", produtoId: null, nome: item.nome || "Serviço", categoria: "Serviços", detalhe: item.detalhe || item.area || "",
      servico: { valor: item.configuracaoValor || "", tipoVeiculo: item.tipoVeiculo || "", area: item.area || "" } };
  }
  const codigo = codigoProduto({ id: item.produtoId, categoria: item.categoria });
  return { ...base, tipo: "produto", produtoId: item.produtoId, codigo, nome: item.nome || item.produtoNome || "Produto",
    categoria: item.categoria, unidade: "un.", detalhe: item.detalhe || codigo };
}

// formaPagamento vem como "PIX", "DEBITO", "DINHEIRO" ou "CREDITO 8X" (vendas antigas podem trazer outros valores).
// Formas gravadas por versões anteriores (ex.: dados iniciais) que não estão mais na lista atual.
const ROTULOS_LEGADOS = { CARTAO: "Cartão" };

function pagamentoDaApi(dto) {
  if (!dto.formaPagamento) return null;
  const [codigo, parcelasTexto] = String(dto.formaPagamento).toUpperCase().split(" ");
  const forma = formasPagamento.find(f => f.valor === codigo);
  const parcelas = dto.parcelas || Number.parseInt(parcelasTexto, 10) || 1;
  return {
    forma: codigo,
    rotulo: forma?.rotulo || ROTULOS_LEGADOS[codigo] || codigo.charAt(0) + codigo.slice(1).toLowerCase(),
    // Vendas antigas, sem status, contam como pagas.
    confirmado: dto.status === "aguardando_pagamento" ? false : dto.pagamentoConfirmado !== false,
    parcelas,
    comJuros: dto.pagamentoComJuros === true,
    valorParcela: Number(dto.valorParcela ?? dto.valorTotal),
    totalCobrado: Number(dto.totalCobrado ?? dto.valorTotal),
    pagoEm: dto.dataPagamento || null
  };
}

const PREFIXOS = { orcamento: "ORC-", rascunho: "RAS-" };

export function vendaDaApi(dto) {
  const status = dto.status === "orcamento" || dto.status === "rascunho" ? dto.status : "finalizada";
  const itens = (dto.itens || []).map(itemDaApi);
  const temCliente = dto.clienteNome || dto.clienteTelefone;
  const temVeiculo = dto.veiculoModelo || dto.veiculoTipo || dto.veiculoAno || dto.veiculoCor || dto.veiculoPlaca;
  return {
    id: dto.id,
    numero: (PREFIXOS[status] || "#") + pad(dto.id),
    status,
    data: dto.data,
    usuarioId: dto.usuarioId,
    usuarioNome: dto.usuarioNome || null,
    cliente: temCliente ? { nome: dto.clienteNome || "", telefone: dto.clienteTelefone || "" } : null,
    veiculo: temVeiculo ? { modelo: dto.veiculoModelo || "", tipo: dto.veiculoTipo || "", ano: dto.veiculoAno || "", cor: dto.veiculoCor || "", placa: dto.veiculoPlaca || "" } : null,
    itens,
    subtotal: itens.reduce((soma, item) => soma + centavos(item.total), 0) / 100,
    desconto: Number(dto.desconto) || 0,
    total: Number(dto.valorTotal),
    pagamento: status === "finalizada" ? pagamentoDaApi(dto) : null,
    observacao: dto.observacao || ""
  };
}

// ---------- Conversão tela -> API ----------

function itensParaApi(itens, { permitirVazio = false } = {}) {
  if (!Array.isArray(itens) || (!itens.length && !permitirVazio)) throw new Error("Adicione ao menos um produto ou serviço.");
  return itens.map(item => {
    const quantidade = Number(item?.quantidade);
    const preco = Number(item?.preco);
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 999 || !Number.isFinite(preco) || preco < 0) {
      throw new Error("A venda contém quantidade ou preço inválido.");
    }
    if (item.tipo === "servico") {
      const nome = texto(item.nome, 100);
      if (!nome) throw new Error("Informe a descrição do serviço.");
      const area = texto(item.servico?.area ?? item.detalhe, 100);
      return { tipo: "servico", produtoId: null, nome, categoria: "Serviços", detalhe: texto(item.detalhe, 120) || area || null, servico: nome,
        tipoVeiculo: texto(item.servico?.tipoVeiculo, 40) || null, area: area || null, configuracaoValor: texto(item.servico?.valor, 30) || null,
        quantidade, preco: reais(preco) };
    }
    return { tipo: "produto", produtoId: String(item.produtoId), nome: texto(item.nome, 100) || "Produto", categoria: texto(item.categoria, 100) || "Sem categoria",
      detalhe: texto(item.detalhe, 120) || null, quantidade, preco: reais(preco) };
  });
}

function descontoParaApi(desconto) {
  const numero = desconto === "" || desconto == null ? 0 : Number(desconto);
  if (!Number.isFinite(numero) || numero < 0) throw new Error("Informe um desconto entre zero e o subtotal.");
  return reais(numero);
}

function corpoDaVenda(dadosVenda, usuario, status, { permitirVazio = false } = {}) {
  const nomeCliente = texto(dadosVenda.cliente?.nome, 80);
  const telefone = texto(dadosVenda.cliente?.telefone, 20);
  const veiculo = dadosVenda.veiculo || {};
  const itens = itensParaApi(dadosVenda.itens, { permitirVazio });
  const desconto = descontoParaApi(dadosVenda.desconto);
  const subtotal = itens.reduce((soma, item) => soma + centavos(item.preco) * item.quantidade, 0);
  if (centavos(desconto) > subtotal) throw new Error("Informe um desconto entre zero e o subtotal.");
  return {
    status,
    usuarioId: String(usuario.id),
    cliente: nomeCliente || null,
    clienteTelefone: telefone || null,
    veiculoModelo: texto(veiculo.modelo) || null,
    veiculoTipo: texto(veiculo.tipo, 40) || null,
    veiculoAno: texto(veiculo.ano, 4) || null,
    veiculoCor: texto(veiculo.cor, 30) || null,
    veiculoPlaca: texto(veiculo.placa, 8).toUpperCase() || null,
    desconto,
    observacao: texto(dadosVenda.observacao, 300) || null,
    itens,
    total: (subtotal - centavos(desconto)) / 100
  };
}

function pagamentoParaApi(pagamento, total) {
  const forma = formasPagamento.find(f => f.valor === pagamento?.forma);
  if (!forma) throw new Error("Selecione a forma de pagamento.");
  const resultado = { pagamento: forma.valor, parcelas: 1, valorParcela: total, totalCobrado: total, pagamentoComJuros: false, pagamentoConfirmado: pagamento.confirmado === true };
  if (forma.valor === "CREDITO") {
    const parcelas = Number(pagamento.parcelas);
    if (!Number.isSafeInteger(parcelas) || parcelas < 1 || parcelas > maximoParcelas) throw new Error("Selecione de 1x a " + maximoParcelas + "x no crédito.");
    const opcao = calcularParcelas(total)[parcelas - 1];
    Object.assign(resultado, { pagamento: "CREDITO " + parcelas + "X", parcelas, valorParcela: opcao.parcela, totalCobrado: opcao.totalPago, pagamentoComJuros: opcao.comJuros });
  }
  return resultado;
}

// ---------- Leitura ----------

async function listarDaApi() {
  return (await dados(api.get("/vendas"))) || [];
}

/** Lista vendas, orçamentos e rascunhos do mais recente para o mais antigo. */
export async function listarVendas() {
  return (await listarDaApi()).map(vendaDaApi);
}

/** Evento disparado quando uma venda, um orçamento ou um pagamento muda (o selo do menu se atualiza). */
export const EVENTO_VENDAS_ALTERADAS = "glic:vendas-alteradas";
function avisarVendasAlteradas() {
  window.dispatchEvent(new Event(EVENTO_VENDAS_ALTERADAS));
}

/** Vendas que ainda aguardam pagamento, da mais recente para a mais antiga (notificações). */
export async function listarVendasAguardandoPagamento() {
  return (await listarDaApi()).filter(venda => venda.status === "aguardando_pagamento").map(vendaDaApi)
    .sort((x, y) => String(y.data).localeCompare(String(x.data)));
}

/** Total de registros da tela de Vendas: vendas, orçamentos e rascunhos (selo do menu lateral). */
export async function contarVendasRegistradas() {
  return (await listarDaApi()).length;
}

export async function obterVenda(id) {
  try {
    return vendaDaApi(await dados(api.get(`/vendas/${encodeURIComponent(id)}`)));
  } catch (erro) {
    if (erro.status === 404) erro.codigo = "VENDA_NAO_ENCONTRADA";
    throw erro;
  }
}

/** Número provável do próximo pedido (somente exibição; o número real vem do servidor). */
export async function proximoNumeroPedido() {
  try {
    const lista = await listarDaApi();
    return "#" + pad(lista.reduce((maior, v) => Math.max(maior, Number(v.id) || 0), 0) + 1);
  } catch {
    return null;
  }
}

// ---------- Orçamentos e rascunhos ----------

/** Abre um orçamento ou rascunho para continuar a edição na Nova venda. */
export async function obterOrcamento(id, usuario) {
  validarUsuario(usuario);
  const venda = await obterVenda(id);
  if (venda.status !== "orcamento" && venda.status !== "rascunho") throw new Error("Este orçamento já foi transformado em venda.");
  return venda;
}

async function salvarEditavel(dadosVenda, usuario, status) {
  validarUsuario(usuario);
  const { total, ...corpo } = corpoDaVenda(dadosVenda, usuario, status, { permitirVazio: status === "rascunho" });
  const resposta = dadosVenda.id
    ? await dados(api.put(`/vendas/${dadosVenda.id}`, { ...corpo, codigo: null }))
    : await dados(api.post("/vendas", { ...corpo, codigo: novoCodigo() }));
  avisarVendasAlteradas();
  return vendaDaApi(resposta);
}

/** Cria (sem id) ou atualiza o orçamento. Não baixa estoque nem gera receita. */
export async function salvarOrcamento(dadosOrcamento, usuario) {
  return salvarEditavel(dadosOrcamento, usuario, "orcamento");
}

/** Guarda a venda em andamento para terminar depois. Pode ficar sem itens; não emite documento. */
export async function salvarRascunho(dadosRascunho, usuario) {
  return salvarEditavel(dadosRascunho, usuario, "rascunho");
}

/** Exclui um orçamento ou rascunho (somente quem o criou). */
export async function excluirOrcamento(id, usuario) {
  validarUsuario(usuario);
  await api.delete(`/vendas/${encodeURIComponent(id)}`, { params: { usuarioId: String(usuario.id) } });
  avisarVendasAlteradas();
}

// ---------- Registro da venda ----------

/**
 * Registra a venda no backend, que baixa o estoque e, se o pagamento foi confirmado, gera a receita.
 * Sem a confirmação, a venda fica "aguardando pagamento" e não mexe em estoque nem no financeiro.
 * dados: { operacaoId, orcamentoId?, cliente, veiculo, itens, desconto, observacao, pagamento: { forma, parcelas, confirmado } }
 */
export async function registrarVenda(dadosVenda, usuario) {
  validarUsuario(usuario);
  if (typeof dadosVenda?.operacaoId !== "string" || !dadosVenda.operacaoId) throw new Error("Identificador da operação ausente. Inicie uma nova venda.");
  const { total, ...corpo } = corpoDaVenda(dadosVenda, usuario, "finalizada");
  const pagamento = pagamentoParaApi(dadosVenda.pagamento, total);
  const resposta = await dados(api.post("/vendas", {
    ...corpo,
    ...pagamento,
    status: pagamento.pagamentoConfirmado ? "finalizada" : "aguardando_pagamento",
    codigo: dadosVenda.operacaoId.slice(0, 36),
    origemOrcamentoId: dadosVenda.orcamentoId ? Number(dadosVenda.orcamentoId) : null
  }));
  if (!resposta?.id) throw new Error("Resposta incompleta do servidor. Consulte o histórico de vendas antes de repetir a operação.");
  avisarVendasAlteradas();
  return vendaDaApi(resposta);
}

/** Confirma o recebimento de uma venda que estava aguardando pagamento. */
export async function registrarPagamento(id, usuario) {
  validarUsuario(usuario);
  const resposta = await dados(api.post(`/vendas/${encodeURIComponent(id)}/pagamento`, { usuarioId: String(usuario.id) }));
  if (!resposta?.id || resposta.status !== "finalizada") throw new Error("O servidor não confirmou o pagamento. Consulte o histórico antes de tentar novamente.");
  avisarVendasAlteradas();
  return vendaDaApi(resposta);
}
