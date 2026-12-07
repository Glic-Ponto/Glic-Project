import { produtosMock } from "../mocks/estoque";
import { movimentacoesMock } from "../mocks/estoque";
import { receitasMock } from "../mocks/financeiro";
import { requisicao } from "./api";
import { aplicarBaixaEstoque } from "./estoqueService";
import { registrarReceitaVenda } from "./financeiroService";
import { formasPagamento, maximoParcelas, rotuloPagamento, statusVenda } from "../constants/vendas";
import { calcularParcelas, moeda } from "../pages/NovaVenda/pagamento";

/*
 * Vendas
 * - Vendas com produtos são gravadas no backend (POST /vendas) e listadas por GET /vendas.
 * - O backend ainda não guarda cliente, veículo, serviços, observação nem o detalhe do pagamento.
 *   Esses dados ficam como "complemento" no navegador (localStorage), ligados ao id do backend.
 * - Serviços não são enviados ao backend. Uma venda só de serviços e os orçamentos ficam apenas
 *   no navegador e aparecem na lista como "Somente neste navegador".
 */

const CHAVE_COMPLEMENTOS = "glic.vendas.complementos.v1";
const CHAVE_LOCAIS = "glic.vendas.locais.v1";
const PERFIS_VENDA = ["FUNCIONARIO", "GERENTE", "ADMIN"];

const copiar = valor => structuredClone(valor);
const centavos = valor => Math.round(Number(valor) * 100);
const reais = valor => centavos(valor) / 100;
const texto = (valor, limite = 80) => (typeof valor === "string" ? valor.trim().slice(0, limite) : "");
const operacoes = new Map();

function ler(chave, padrao) {
  try {
    const bruto = window.localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : padrao;
  } catch {
    return padrao;
  }
}
function gravar(chave, valor) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}
const lerLocais = () => (Array.isArray(ler(CHAVE_LOCAIS, [])) ? ler(CHAVE_LOCAIS, []) : []);
const lerComplementos = () => {
  const dados = ler(CHAVE_COMPLEMENTOS, {});
  return dados && typeof dados === "object" ? dados : {};
};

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

const numeroPedido = id => "#" + String(id).padStart(4, "0");
const idVendaServidor = id => "V-" + String(id).padStart(4, "0");
const idServidorDeVenda = id => {
  const numero = /^V-(\d+)$/.exec(id || "");
  return numero ? Number(numero[1]) : null;
};
function proximoIdLocal(prefixo) {
  const maior = lerLocais().reduce((max, v) => {
    const casa = new RegExp("^" + prefixo + "-(\\d+)$").exec(v.id || "");
    return casa ? Math.max(max, Number(casa[1])) : max;
  }, 0);
  return prefixo + "-" + String(maior + 1).padStart(4, "0");
}

// ---------- Normalização dos dados da tela ----------

function normalizarCliente(cliente) {
  const nome = texto(cliente?.nome);
  const telefone = texto(cliente?.telefone, 20);
  return nome || telefone ? { nome, telefone } : null;
}
function normalizarVeiculo(veiculo) {
  const modelo = texto(veiculo?.modelo);
  const tipo = texto(veiculo?.tipo, 40);
  const ano = texto(veiculo?.ano, 4);
  const cor = texto(veiculo?.cor, 30);
  const placa = texto(veiculo?.placa, 8).toUpperCase();
  return modelo || tipo || ano || cor || placa ? { modelo, tipo, ano, cor, placa } : null;
}

function normalizarItens(itens, { conferirEstoque }) {
  if (!Array.isArray(itens) || !itens.length) throw new Error("Adicione ao menos um produto ou serviço.");
  return itens.map((item, indice) => {
    const quantidade = Number(item?.quantidade);
    const preco = Number(item?.preco);
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 999 || !Number.isFinite(preco) || preco < 0 || preco > 1e7) {
      throw new Error("A venda contém quantidade ou preço inválido.");
    }
    const base = { id: texto(item.id, 60) || "item-" + indice, quantidade, preco: reais(preco), total: (centavos(preco) * quantidade) / 100 };
    if (item.tipo === "servico") {
      const nome = texto(item.nome);
      if (!nome) throw new Error("Informe a descrição do serviço.");
      return { ...base, tipo: "servico", nome, detalhe: texto(item.detalhe, 120), servico: item.servico ? { valor: texto(item.servico.valor, 30), tipoVeiculo: texto(item.servico.tipoVeiculo), area: texto(item.servico.area) } : null };
    }
    const produto = produtosMock.find(p => p.id === item?.produtoId);
    if (!produto) throw new Error((item?.nome || "Um produto") + " não está mais disponível no estoque.");
    if (conferirEstoque && centavos(produto.preco) !== centavos(preco)) throw new Error("O preço de " + produto.nome + " mudou. Remova e adicione o produto novamente.");
    return { ...base, tipo: "produto", produtoId: produto.id, codigo: codigoProduto(produto), nome: produto.nome, categoria: produto.categoria, unidade: produto.unidade || "un.", detalhe: codigoProduto(produto) + (produto.marca ? " · " + produto.marca : "") };
  });
}

function calcularTotais(itens, desconto) {
  const subtotalCentavos = itens.reduce((soma, item) => soma + centavos(item.total), 0);
  const numero = desconto === "" || desconto == null ? 0 : Number(desconto);
  if (!Number.isFinite(numero) || numero < 0 || centavos(numero) > subtotalCentavos) throw new Error("Informe um desconto entre zero e o subtotal.");
  const descontoCentavos = centavos(numero);
  return { subtotal: subtotalCentavos / 100, desconto: descontoCentavos / 100, total: (subtotalCentavos - descontoCentavos) / 100 };
}

function prepararPagamento(pagamento, total) {
  const forma = formasPagamento.find(f => f.valor === pagamento?.forma);
  if (!forma) throw new Error("Selecione a forma de pagamento.");
  const confirmado = pagamento.confirmado === true;
  const resultado = { forma: forma.valor, rotulo: forma.rotulo, confirmado, parcelas: 1, comJuros: false, valorParcela: total, totalCobrado: total, codigo: forma.valor };
  if (forma.valor === "CREDITO") {
    const parcelas = Number(pagamento.parcelas);
    if (!Number.isSafeInteger(parcelas) || parcelas < 1 || parcelas > maximoParcelas) throw new Error("Selecione de 1x a " + maximoParcelas + "x no crédito.");
    const opcao = calcularParcelas(total)[parcelas - 1];
    Object.assign(resultado, { parcelas, comJuros: opcao.comJuros, valorParcela: opcao.parcela, totalCobrado: opcao.totalPago, codigo: "CREDITO " + parcelas + "X" });
  }
  return resultado;
}

export function textoPagamento(pagamento) {
  if (!pagamento) return "Não informado";
  if (typeof pagamento === "string") return pagamento;
  if (pagamento.confirmado === false) return (pagamento.forma === "CREDITO" ? "Crédito " + pagamento.parcelas + "x" : pagamento.rotulo || "Pagamento") + " · Aguardando pagamento";
  if (pagamento.forma === "CREDITO") return "Crédito · " + pagamento.parcelas + "x de " + moeda(pagamento.valorParcela) + (pagamento.comJuros ? " (com juros)" : " sem juros");
  if (pagamento.forma === "DINHEIRO") return "Dinheiro · Pagamento à vista";
  if (pagamento.forma === "PIX") return "Pix · Pagamento à vista";
  if (pagamento.forma === "DEBITO") return "Débito · Pagamento à vista";
  return pagamento.rotulo || "Não informado";
}

const dataHoraLocal = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "T" + [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, "0")).join(":");

// ---------- Leitura ----------

function vendaDoServidor(dto, complemento) {
  const id = idVendaServidor(dto.id);
  const itensServidor = (dto.itens || []).map((item, indice) => ({
    id: "srv-" + (item.id ?? indice),
    tipo: "produto",
    produtoId: item.produtoId != null ? "p-" + String(item.produtoId).padStart(3, "0") : null,
    nome: item.produtoNome || "Produto",
    detalhe: "",
    quantidade: Number(item.quantidade) || 0,
    preco: Number(item.precoUnitario) || 0,
    total: Number(item.subtotal) || (Number(item.precoUnitario) || 0) * (Number(item.quantidade) || 0)
  }));
  const base = {
    id,
    numero: numeroPedido(dto.id),
    origem: "servidor",
    status: "finalizada",
    data: dto.data,
    usuarioId: dto.usuarioId != null ? String(dto.usuarioId) : null,
    usuarioNome: dto.usuarioNome || null,
    cliente: null,
    veiculo: null,
    itens: itensServidor,
    subtotal: reais(itensServidor.reduce((s, i) => s + i.total, 0)),
    desconto: Number(dto.desconto) || 0,
    total: Number(dto.valorTotal) || 0,
    pagamento: rotuloPagamento(dto.formaPagamento),
    observacao: dto.observacao || ""
  };
  // O complemento só vale se ainda corresponde a esta venda (o banco pode ter sido recriado).
  const confere = complemento && centavos(complemento.valorServidor) === centavos(base.total) && complemento.quantidadeProdutos === itensServidor.length;
  if (!confere) return base;
  return { ...base, ...copiar(complemento.dados), id, numero: base.numero, origem: "servidor", status: "finalizada", data: base.data || complemento.dados.data };
}

async function buscarServidor() {
  const resposta = await requisicao("/vendas");
  return Array.isArray(resposta) ? resposta : [];
}

/** Lista vendas do backend + orçamentos e vendas locais. Nunca lança erro por falha do servidor. */
export async function listarVendas() {
  const locais = lerLocais();
  const complementos = lerComplementos();
  let servidor = [];
  let servidorDisponivel = true;
  try {
    servidor = (await buscarServidor()).map(dto => vendaDoServidor(dto, complementos[dto.id]));
  } catch {
    servidorDisponivel = false;
  }
  const vendas = [...servidor, ...locais.map(copiar)].sort((a, b) => new Date(b.data) - new Date(a.data));
  return { vendas, servidorDisponivel };
}

export async function obterVenda(id) {
  const idServidor = idServidorDeVenda(id);
  if (idServidor == null) {
    const local = lerLocais().find(v => v.id === id);
    if (local) return copiar(local);
  } else {
    let lista;
    try {
      lista = await buscarServidor();
    } catch (erro) {
      erro.codigo = "SERVIDOR_INDISPONIVEL";
      throw erro;
    }
    const dto = lista.find(v => v.id === idServidor);
    if (dto) return vendaDoServidor(dto, lerComplementos()[dto.id]);
  }
  const erro = new Error("Venda não encontrada.");
  erro.codigo = "VENDA_NAO_ENCONTRADA";
  throw erro;
}

/** Número provável do próximo pedido (exibição). */
export async function proximoNumeroPedido() {
  try {
    const lista = await buscarServidor();
    return numeroPedido(lista.reduce((max, v) => Math.max(max, Number(v.id) || 0), 0) + 1);
  } catch {
    return null;
  }
}

// ---------- Orçamentos ----------

export async function obterOrcamento(id, usuario) {
  validarUsuario(usuario);
  const orcamento = lerLocais().find(v => v.id === id && statusVenda(v) === "orcamento");
  if (!orcamento) throw new Error("Orçamento não encontrado neste navegador.");
  return copiar(orcamento);
}

export async function salvarOrcamento(dados, usuario) {
  validarUsuario(usuario);
  const itens = normalizarItens(dados.itens, { conferirEstoque: false });
  const totais = calcularTotais(itens, dados.desconto);
  const locais = lerLocais();
  const existente = dados.id ? locais.find(v => v.id === dados.id && statusVenda(v) === "orcamento") : null;
  const orcamento = {
    id: existente?.id || proximoIdLocal("ORC"),
    numero: existente?.id || null,
    origem: "local",
    status: "orcamento",
    data: new Date().toISOString(),
    criadoEm: existente?.criadoEm || new Date().toISOString(),
    usuarioId: usuario.id,
    usuarioNome: usuario.nome,
    cliente: normalizarCliente(dados.cliente),
    veiculo: normalizarVeiculo(dados.veiculo),
    itens,
    ...totais,
    pagamento: null,
    observacao: texto(dados.observacao, 300)
  };
  orcamento.numero = orcamento.id;
  const novos = existente ? locais.map(v => (v.id === existente.id ? orcamento : v)) : [...locais, orcamento];
  if (!gravar(CHAVE_LOCAIS, novos)) throw new Error("Não foi possível salvar o orçamento neste navegador.");
  return copiar(orcamento);
}

export async function excluirOrcamento(id, usuario) {
  validarUsuario(usuario);
  const locais = lerLocais();
  if (!locais.some(v => v.id === id && statusVenda(v) === "orcamento")) throw new Error("Orçamento não encontrado.");
  if (!gravar(CHAVE_LOCAIS, locais.filter(v => v.id !== id))) throw new Error("Não foi possível excluir o orçamento.");
}

// ---------- Registro da venda ----------

/**
 * Registra a venda.
 * dados: { operacaoId, orcamentoId?, cliente, veiculo, itens, desconto, observacao, pagamento: { forma, parcelas, confirmado } }
 * Itens de produto vão ao backend; serviços ficam no complemento local.
 */
export async function registrarVenda(dados, usuario) {
  validarUsuario(usuario);
  if (typeof dados?.operacaoId !== "string" || !dados.operacaoId) throw new Error("Identificador da operação ausente. Inicie uma nova venda.");
  const chave = usuario.id + ":" + dados.operacaoId;
  if (operacoes.has(chave)) return copiar(operacoes.get(chave));

  const itens = normalizarItens(dados.itens, { conferirEstoque: true });
  const totais = calcularTotais(itens, dados.desconto);
  const pagamento = prepararPagamento(dados.pagamento, totais.total);
  const agora = new Date();
  const produtos = itens.filter(i => i.tipo === "produto");
  const dadosVenda = {
    status: "finalizada",
    data: agora.toISOString(),
    usuarioId: usuario.id,
    usuarioNome: usuario.nome,
    cliente: normalizarCliente(dados.cliente),
    veiculo: normalizarVeiculo(dados.veiculo),
    itens,
    ...totais,
    pagamento,
    observacao: texto(dados.observacao, 300)
  };

  let venda;
  if (!produtos.length) {
    // Somente serviços: não vai ao backend (decisão do projeto) e fica neste navegador.
    venda = { ...dadosVenda, id: proximoIdLocal("SRV"), origem: "local" };
    venda.numero = venda.id;
    if (!gravar(CHAVE_LOCAIS, [...lerLocais(), venda])) throw new Error("Não foi possível registrar a venda neste navegador.");
  } else {
    const subtotalProdutos = produtos.reduce((s, i) => s + centavos(i.total), 0) / 100;
    const descontoServidor = Math.min(totais.desconto, subtotalProdutos);
    const quantidades = produtosMock.map(p => p.quantidade);
    const movimentosAntes = movimentacoesMock.length;
    const receitasAntes = receitasMock.length;
    let resposta;
    try {
      // Mantém o comportamento atual da sessão (movimentação de saída e receita em memória).
      aplicarBaixaEstoque(produtos, dados.operacaoId);
      resposta = await requisicao("/vendas", {
        method: "POST",
        body: JSON.stringify({
          codigo: dados.operacaoId.slice(0, 36),
          status: "finalizada",
          data: dataHoraLocal(agora),
          desconto: descontoServidor,
          usuarioId: String(usuario.id),
          usuarioNome: usuario.nome,
          cliente: dadosVenda.cliente?.nome || null,
          veiculo: dadosVenda.veiculo ? [dadosVenda.veiculo.modelo, dadosVenda.veiculo.placa].filter(Boolean).join(" · ") : null,
          pagamento: pagamento.codigo,
          itens: produtos.map(i => ({ produtoId: i.produtoId, nome: i.nome, categoria: i.categoria, servico: "", tipoVeiculo: "", area: "", quantidade: i.quantidade, preco: i.preco }))
        })
      });
      if (!resposta?.id) throw Object.assign(new Error("Resposta inválida do servidor."), { status: 500 });
    } catch (erroApi) {
      produtosMock.forEach((p, i) => { p.quantidade = quantidades[i]; });
      movimentacoesMock.splice(movimentosAntes);
      receitasMock.splice(receitasAntes);
      const erro = new Error(erroApi.status
        ? "O servidor recusou a venda (HTTP " + erroApi.status + "). Nada foi registrado; revise os dados e tente novamente."
        : erroApi.message?.startsWith("Estoque insuficiente") ? erroApi.message
        : "Não foi possível conectar ao servidor. A venda não foi registrada; tente novamente.");
      erro.causa = erroApi;
      throw erro;
    }
    venda = { ...dadosVenda, id: idVendaServidor(resposta.id), numero: numeroPedido(resposta.id), origem: "servidor", data: dadosVenda.data };
    const complementos = lerComplementos();
    complementos[resposta.id] = { valorServidor: Number(resposta.valorTotal), quantidadeProdutos: (resposta.itens || []).length, dados: dadosVenda };
    venda.complementoSalvo = gravar(CHAVE_COMPLEMENTOS, complementos);
    // A receita só entra quando o pagamento foi confirmado.
    if (pagamento.confirmado) {
      try { registrarReceitaVenda(venda); } catch { /* receita em memória é apenas ilustrativa */ }
    }
  }

  if (dados.orcamentoId) gravar(CHAVE_LOCAIS, lerLocais().filter(v => v.id !== dados.orcamentoId));
  operacoes.set(chave, copiar(venda));
  return copiar(venda);
}

// ---------- Pagamento posterior ----------

/**
 * Marca como paga uma venda registrada como "Aguardando pagamento".
 * O backend não guarda o status do pagamento: ele fica no complemento (ou no registro local) deste navegador.
 */
export async function registrarPagamento(id, usuario) {
  validarUsuario(usuario);
  const idServidor = idServidorDeVenda(id);
  let atual;
  let salvar;
  if (idServidor == null) {
    const locais = lerLocais();
    atual = locais.find(v => v.id === id);
    salvar = venda => gravar(CHAVE_LOCAIS, locais.map(v => (v.id === id ? venda : v)));
  } else {
    const complementos = lerComplementos();
    const complemento = complementos[idServidor];
    atual = complemento ? { ...complemento.dados, id } : null;
    salvar = venda => {
      const { id: _id, ...dados } = venda;
      complementos[idServidor] = { ...complemento, dados };
      return gravar(CHAVE_COMPLEMENTOS, complementos);
    };
  }
  if (!atual || statusVenda(atual) !== "aguardando_pagamento") throw new Error("Esta venda não está aguardando pagamento neste navegador.");

  const pagamento = { ...atual.pagamento, confirmado: true, pagoEm: new Date().toISOString() };
  const venda = { ...atual, pagamento };
  if (!salvar(venda)) throw new Error("Não foi possível registrar o pagamento neste navegador.");
  try { registrarReceitaVenda(venda); } catch { /* receita em memória é apenas ilustrativa */ }
  return copiar(venda);
}
