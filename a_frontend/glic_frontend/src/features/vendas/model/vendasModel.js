import { api, dados } from "../../../api/api";
import { formasPagamento, maximoParcelas } from "../../../constants/vendas";
import { calcularParcelas, moeda } from "./parcelamento";

/*
 * Vendas e orçamentos: tudo é gravado e lido no backend (/vendas).
 * A tela trabalha com o formato abaixo; as funções vendaDaApi e corpoDaVenda fazem a conversão.
 *   { id, numero, status: "finalizada" | "orcamento", data, usuarioId, usuarioNome,
 *     cliente: { nome, telefone } | null, veiculo: { modelo, tipo, ano, cor, placa } | null,
 *     itens: [{ id, tipo: "produto" | "servico", produtoId, codigo, nome, categoria, unidade, detalhe,
 *               quantidade, preco, total, servico }],
 *     subtotal, desconto, total, observacao,
 *     pagamento: { forma, rotulo, confirmado, parcelas, comJuros, valorParcela, totalCobrado, pagoEm } | null }
 */

const PERFIS_VENDA = ["FUNCIONARIO", "GERENTE", "ADMIN"];

const centavos = valor => Math.round(Number(valor) * 100);
const texto = (valor, limite = 80) => (typeof valor === "string" ? valor.trim().slice(0, limite) : "");
const pad = id => String(id).padStart(4, "0");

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
  const base = { id: "item-" + item.id, quantidade: item.quantidade, preco: item.precoUnitario, total: item.subtotal };
  if (item.tipo === "SERVICO") {
    return { ...base, tipo: "servico", produtoId: null, nome: item.nome, categoria: "Serviços", detalhe: item.area || "", servico: { valor: "", tipoVeiculo: item.tipoVeiculo || "", area: item.area || "" } };
  }
  const codigo = codigoProduto({ id: item.produtoId, categoria: item.categoria });
  return { ...base, tipo: "produto", produtoId: item.produtoId, codigo, nome: item.nome, categoria: item.categoria, unidade: item.unidade || "un.", detalhe: codigo + (item.marca ? " · " + item.marca : "") };
}

function pagamentoDaApi(pagamento) {
  if (!pagamento) return null;
  const forma = formasPagamento.find(f => f.valor === pagamento.forma);
  return {
    forma: pagamento.forma,
    rotulo: forma?.rotulo || pagamento.forma,
    confirmado: pagamento.confirmado === true,
    parcelas: pagamento.parcelas || 1,
    comJuros: pagamento.comJuros === true,
    valorParcela: pagamento.valorParcela,
    totalCobrado: pagamento.totalCobrado,
    pagoEm: pagamento.pagoEm || null
  };
}

export function vendaDaApi(dto) {
  const orcamento = dto.status === "ORCAMENTO";
  return {
    id: dto.id,
    numero: (orcamento ? "ORC-" : "#") + pad(dto.id),
    status: orcamento ? "orcamento" : "finalizada",
    data: dto.data,
    usuarioId: dto.usuarioId,
    usuarioNome: dto.usuarioNome || null,
    cliente: dto.cliente ? { nome: dto.cliente.nome || "", telefone: dto.cliente.telefone || "" } : null,
    veiculo: dto.veiculo ? { modelo: dto.veiculo.modelo || "", tipo: dto.veiculo.tipo || "", ano: dto.veiculo.ano || "", cor: dto.veiculo.cor || "", placa: dto.veiculo.placa || "" } : null,
    itens: (dto.itens || []).map(itemDaApi),
    subtotal: dto.subtotal,
    desconto: dto.desconto || 0,
    total: dto.valorTotal,
    pagamento: orcamento ? null : pagamentoDaApi(dto.pagamento),
    observacao: dto.observacao || ""
  };
}

// ---------- Conversão tela -> API ----------

function clienteParaApi(cliente) {
  const nome = texto(cliente?.nome, 100);
  const telefone = texto(cliente?.telefone, 20);
  return nome || telefone ? { nome, telefone } : null;
}
function veiculoParaApi(veiculo) {
  const dadosVeiculo = {
    modelo: texto(veiculo?.modelo),
    tipo: texto(veiculo?.tipo, 40),
    ano: texto(veiculo?.ano, 4),
    cor: texto(veiculo?.cor, 30),
    placa: texto(veiculo?.placa, 8).toUpperCase()
  };
  return Object.values(dadosVeiculo).some(Boolean) ? dadosVeiculo : null;
}
function itensParaApi(itens) {
  if (!Array.isArray(itens) || !itens.length) throw new Error("Adicione ao menos um produto ou serviço.");
  return itens.map(item => {
    const quantidade = Number(item?.quantidade);
    const preco = Number(item?.preco);
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 999 || !Number.isFinite(preco) || preco < 0) {
      throw new Error("A venda contém quantidade ou preço inválido.");
    }
    if (item.tipo === "servico") {
      const descricao = texto(item.nome, 100);
      if (!descricao) throw new Error("Informe a descrição do serviço.");
      return { tipo: "SERVICO", descricao, area: texto(item.servico?.area ?? item.detalhe, 100) || null, tipoVeiculo: texto(item.servico?.tipoVeiculo, 40) || null, quantidade, preco: centavos(preco) / 100 };
    }
    return { tipo: "PRODUTO", produtoId: item.produtoId, quantidade, preco: centavos(preco) / 100 };
  });
}
function descontoParaApi(desconto) {
  const numero = desconto === "" || desconto == null ? 0 : Number(desconto);
  if (!Number.isFinite(numero) || numero < 0) throw new Error("Informe um desconto entre zero e o subtotal.");
  return centavos(numero) / 100;
}
function corpoDaVenda(dados, usuario) {
  return {
    usuarioId: usuario.id,
    cliente: clienteParaApi(dados.cliente),
    veiculo: veiculoParaApi(dados.veiculo),
    itens: itensParaApi(dados.itens),
    desconto: descontoParaApi(dados.desconto),
    observacao: texto(dados.observacao, 300) || null
  };
}

function pagamentoParaApi(pagamento, total) {
  const forma = formasPagamento.find(f => f.valor === pagamento?.forma);
  if (!forma) throw new Error("Selecione a forma de pagamento.");
  const resultado = { forma: forma.valor, parcelas: 1, valorParcela: total, totalCobrado: total, comJuros: false, confirmado: pagamento.confirmado === true };
  if (forma.valor === "CREDITO") {
    const parcelas = Number(pagamento.parcelas);
    if (!Number.isSafeInteger(parcelas) || parcelas < 1 || parcelas > maximoParcelas) throw new Error("Selecione de 1x a " + maximoParcelas + "x no crédito.");
    const opcao = calcularParcelas(total)[parcelas - 1];
    Object.assign(resultado, { parcelas, valorParcela: opcao.parcela, totalCobrado: opcao.totalPago, comJuros: opcao.comJuros });
  }
  return resultado;
}

// ---------- Leitura ----------

/** Lista vendas e orçamentos do mais recente para o mais antigo. */
export async function listarVendas() {
  return ((await dados(api.get("/vendas"))) || []).map(vendaDaApi);
}

/** Evento disparado quando uma venda, um orçamento ou um pagamento muda (o selo do menu se atualiza). */
export const EVENTO_VENDAS_ALTERADAS = "glic:vendas-alteradas";
function avisarVendasAlteradas() {
  window.dispatchEvent(new Event(EVENTO_VENDAS_ALTERADAS));
}

/** Vendas finalizadas que ainda aguardam pagamento, da mais recente para a mais antiga (notificações). */
export async function listarVendasAguardandoPagamento() {
  const lista = (await dados(api.get("/vendas", { params: { status: "FINALIZADA" } }))) || [];
  return lista.filter(venda => venda.statusPagamento === "AGUARDANDO").map(vendaDaApi)
    .sort((x, y) => String(y.data).localeCompare(String(x.data)));
}

/** Total de registros da tela de Vendas: vendas pagas, aguardando pagamento e orçamentos (selo do menu lateral). */
export async function contarVendasRegistradas() {
  const lista = (await dados(api.get("/vendas"))) || [];
  return lista.length;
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
    const lista = (await dados(api.get("/vendas"))) || [];
    return "#" + pad(lista.reduce((maior, v) => Math.max(maior, Number(v.id) || 0), 0) + 1);
  } catch {
    return null;
  }
}

// ---------- Orçamentos ----------

export async function obterOrcamento(id, usuario) {
  validarUsuario(usuario);
  const venda = await obterVenda(id);
  if (venda.status !== "orcamento") throw new Error("Este orçamento já foi transformado em venda.");
  return venda;
}

/** Cria (sem id) ou atualiza o orçamento. Não baixa estoque nem gera receita. */
export async function salvarOrcamento(dadosOrcamento, usuario) {
  validarUsuario(usuario);
  const corpo = corpoDaVenda(dadosOrcamento, usuario);
  const resposta = dadosOrcamento.id
    ? await dados(api.put(`/vendas/orcamentos/${dadosOrcamento.id}`, corpo))
    : await dados(api.post("/vendas/orcamentos", corpo));
  avisarVendasAlteradas();
  return vendaDaApi(resposta);
}

export async function excluirOrcamento(id, usuario) {
  validarUsuario(usuario);
  await api.delete(`/vendas/orcamentos/${id}`);
  avisarVendasAlteradas();
}

// ---------- Registro da venda ----------

/**
 * Registra a venda no backend, que baixa o estoque e, se o pagamento foi confirmado, gera a receita.
 * dados: { operacaoId, orcamentoId?, cliente, veiculo, itens, desconto, observacao, pagamento: { forma, parcelas, confirmado } }
 */
export async function registrarVenda(dadosVenda, usuario) {
  validarUsuario(usuario);
  if (typeof dadosVenda?.operacaoId !== "string" || !dadosVenda.operacaoId) throw new Error("Identificador da operação ausente. Inicie uma nova venda.");
  const corpo = corpoDaVenda(dadosVenda, usuario);
  const subtotal = corpo.itens.reduce((soma, item) => soma + centavos(item.preco) * item.quantidade, 0);
  if (centavos(corpo.desconto) > subtotal) throw new Error("Informe um desconto entre zero e o subtotal.");
  const total = (subtotal - centavos(corpo.desconto)) / 100;
  const resposta = await dados(api.post("/vendas", {
    ...corpo,
    codigoOperacao: dadosVenda.operacaoId.slice(0, 64),
    orcamentoId: dadosVenda.orcamentoId || null,
    pagamento: pagamentoParaApi(dadosVenda.pagamento, total)
  }));
  avisarVendasAlteradas();
  return vendaDaApi(resposta);
}

/** Confirma o recebimento de uma venda que estava aguardando pagamento. */
export async function registrarPagamento(id, usuario) {
  validarUsuario(usuario);
  const venda = vendaDaApi(await dados(api.patch(`/vendas/${id}/pagamento`)));
  avisarVendasAlteradas();
  return venda;
}
