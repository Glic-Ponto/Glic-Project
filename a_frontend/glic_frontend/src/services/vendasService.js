import { requisicao } from "./api";
import { listarProdutos } from "./estoqueService";
import { formasPagamento, maximoParcelas, rotuloPagamento } from "../constants/vendas";
import { calcularParcelas, moeda } from "../pages/NovaVenda/pagamento";

// As chaves antigas ficam intocadas para recuperação assistida. Nenhum registro
// local é apresentado como venda ou importado automaticamente para o banco.
export const CHAVES_VENDAS_LEGADAS = ["glic.vendas.complementos.v1", "glic.vendas.locais.v1"];
const PERFIS_VENDA = ["FUNCIONARIO", "GERENTE", "ADMIN"];
const centavos = valor => Math.round(Number(valor) * 100);
const reais = valor => centavos(valor) / 100;
const texto = (valor, limite = 80) => {
  if (typeof valor !== "string") return "";
  const limpo = valor.trim();
  if (limpo.length > limite) throw new Error("Texto excede " + limite + " caracteres.");
  return limpo;
};
const numeroPedido = id => "#" + String(id).padStart(4, "0");
const idExibido = id => "V-" + String(id).padStart(4, "0");
const idNumerico = id => {
  const match = /^V-(\d+)$/.exec(String(id || ""));
  if (!match) throw Object.assign(new Error("Identificador da venda inválido."), { codigo: "VENDA_NAO_ENCONTRADA" });
  return Number(match[1]);
};

export const podeVender = usuario => PERFIS_VENDA.includes(usuario?.perfil);
function validarUsuario(usuario) {
  if (!Number.isSafeInteger(Number(usuario?.id)) || !podeVender(usuario)) throw new Error("Selecione um vendedor válido para registrar a operação.");
}
function semAcento(valor) { return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
export function codigoProduto(produto) {
  const prefixo = (semAcento(produto?.categoria).replace(/[^a-z]/gi, "").slice(0, 3) || "PRD").toUpperCase();
  const numero = String(produto?.id ?? "").replace(/\D/g, "") || "0";
  return prefixo + "-" + numero.padStart(3, "0").slice(-3);
}
function normalizarCliente(cliente) {
  const nome = texto(cliente?.nome), telefone = texto(cliente?.telefone, 20);
  return nome || telefone ? { nome, telefone } : null;
}
function normalizarVeiculo(veiculo) {
  const modelo = texto(veiculo?.modelo), tipo = texto(veiculo?.tipo, 40), ano = texto(veiculo?.ano, 4);
  const cor = texto(veiculo?.cor, 30), placa = texto(veiculo?.placa, 8).toUpperCase();
  return modelo || tipo || ano || cor || placa ? { modelo, tipo, ano, cor, placa } : null;
}
function normalizarItens(itens, produtos, conferirPreco, permitirVazio = false) {
  if (!Array.isArray(itens) || (!itens.length && !permitirVazio)) throw new Error("Adicione ao menos um produto ou serviço.");
  return itens.map(item => {
    const quantidade = Number(item?.quantidade), preco = Number(item?.preco);
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 999 || !Number.isFinite(preco) || preco < 0 || preco > 1e7)
      throw new Error("A operação contém quantidade ou preço inválido.");
    const comum = { quantidade, preco: reais(preco), total: centavos(preco) * quantidade / 100 };
    if (item.tipo === "servico") {
      const nome = texto(item.nome, 100);
      if (!nome) throw new Error("Informe o nome do serviço.");
      return { ...comum, tipo: "servico", nome, categoria: "Serviços", detalhe: texto(item.detalhe, 120),
        servico: { valor: texto(item.servico?.valor, 30), tipoVeiculo: texto(item.servico?.tipoVeiculo, 40), area: texto(item.servico?.area || item.detalhe, 100) } };
    }
    const produto = produtos.find(p => Number(p.id) === Number(item.produtoId));
    if (!produto) throw new Error((item.nome || "Um produto") + " não está disponível no estoque.");
    if (conferirPreco && centavos(produto.preco) !== centavos(preco))
      throw new Error("O preço de " + produto.nome + " mudou. Remova e adicione o produto novamente.");
    return { ...comum, tipo: "produto", produtoId: Number(produto.id), nome: produto.nome,
      categoria: produto.categoria, detalhe: codigoProduto(produto) + (produto.marca ? " · " + produto.marca : "") };
  });
}
function calcularTotais(itens, desconto) {
  const subtotal = itens.reduce((s, item) => s + centavos(item.total), 0);
  const valor = desconto === "" || desconto == null ? 0 : Number(desconto);
  if (!Number.isFinite(valor) || valor < 0 || centavos(valor) > subtotal) throw new Error("Desconto inválido.");
  return { subtotal: subtotal / 100, desconto: reais(valor), total: (subtotal - centavos(valor)) / 100 };
}
function prepararPagamento(pagamento, total) {
  const forma = formasPagamento.find(f => f.valor === pagamento?.forma);
  if (!forma) throw new Error("Selecione a forma de pagamento.");
  const confirmado = pagamento.confirmado === true;
  const resultado = { forma: forma.valor, rotulo: forma.rotulo, confirmado, parcelas: 1,
    comJuros: false, valorParcela: total, totalCobrado: total, codigo: forma.valor };
  if (forma.valor === "CREDITO") {
    const parcelas = Number(pagamento.parcelas);
    if (!Number.isSafeInteger(parcelas) || parcelas < 1 || parcelas > maximoParcelas) throw new Error("Número de parcelas inválido.");
    const opcao = calcularParcelas(total)[parcelas - 1];
    Object.assign(resultado, { parcelas, comJuros: opcao.comJuros, valorParcela: opcao.parcela,
      totalCobrado: opcao.totalPago, codigo: "CREDITO " + parcelas + "X" });
  }
  return resultado;
}
export function textoPagamento(pagamento) {
  if (!pagamento) return "Não informado";
  if (typeof pagamento === "string") return pagamento;
  if (!pagamento.confirmado) return (pagamento.rotulo || rotuloPagamento(pagamento.forma)) + " · Aguardando pagamento";
  if (pagamento.forma === "CREDITO") return "Crédito · " + pagamento.parcelas + "x de " + moeda(pagamento.valorParcela);
  return pagamento.rotulo || rotuloPagamento(pagamento.forma);
}
function vendaDoServidor(dto) {
  const itens = (dto.itens || []).map(item => ({
    id: String(item.id), tipo: item.tipo || "produto", produtoId: item.produtoId,
    nome: item.nome || item.produtoNome || "Produto", categoria: item.categoria,
    detalhe: item.detalhe || "", quantidade: Number(item.quantidade),
    preco: Number(item.precoUnitario), total: Number(item.subtotal),
    servico: item.tipo === "servico" ? { valor: item.configuracaoValor || "", tipoVeiculo: item.tipoVeiculo || "", area: item.area || "" } : null
  }));
  const forma = dto.formaPagamento?.split(" ")[0] || null;
  const pagamento = dto.pagamentoConfirmado == null && dto.status == null
    ? rotuloPagamento(dto.formaPagamento)
    : dto.formaPagamento ? { forma, rotulo: rotuloPagamento(dto.formaPagamento), confirmado: dto.pagamentoConfirmado === true,
      parcelas: dto.parcelas || 1, comJuros: dto.pagamentoComJuros === true,
      valorParcela: Number(dto.valorParcela ?? dto.valorTotal), totalCobrado: Number(dto.totalCobrado ?? dto.valorTotal),
      pagoEm: dto.dataPagamento || null } : null;
  return {
    id: idExibido(dto.id), numero: numeroPedido(dto.id), origem: "servidor",
    status: dto.status || "finalizada", data: dto.data,
    usuarioId: dto.usuarioId, usuarioNome: dto.usuarioNome,
    cliente: dto.clienteNome || dto.clienteTelefone ? { nome: dto.clienteNome || "", telefone: dto.clienteTelefone || "" } : null,
    veiculo: dto.veiculoModelo || dto.veiculoTipo || dto.veiculoPlaca ? { modelo: dto.veiculoModelo || "",
      tipo: dto.veiculoTipo || "", ano: dto.veiculoAno || "", cor: dto.veiculoCor || "", placa: dto.veiculoPlaca || "" } : null,
    itens, subtotal: reais(itens.reduce((s, i) => s + centavos(i.total), 0) / 100),
    desconto: Number(dto.desconto), total: Number(dto.valorTotal), pagamento, observacao: dto.observacao || ""
  };
}
async function enviar(dados, usuario, status, { id, codigo, pagamento } = {}) {
  validarUsuario(usuario);
  const itens = normalizarItens(dados.itens, await listarProdutos(), status === "finalizada", status === "rascunho");
  const totais = calcularTotais(itens, dados.desconto);
  const cliente = normalizarCliente(dados.cliente), veiculo = normalizarVeiculo(dados.veiculo);
  const corpo = {
    codigo: codigo || dados.operacaoId || globalThis.crypto.randomUUID(), status, usuarioId: String(usuario.id),
    origemOrcamentoId: (status === "finalizada" || status === "aguardando_pagamento") && dados.orcamentoId ? idNumerico(dados.orcamentoId) : null,
    cliente: cliente?.nome || null, clienteTelefone: cliente?.telefone || null,
    veiculoModelo: veiculo?.modelo || null, veiculoTipo: veiculo?.tipo || null,
    veiculoAno: veiculo?.ano || null, veiculoCor: veiculo?.cor || null, veiculoPlaca: veiculo?.placa || null,
    desconto: totais.desconto, observacao: texto(dados.observacao, 300),
    pagamento: pagamento?.codigo || null, parcelas: pagamento?.parcelas || 1,
    pagamentoConfirmado: pagamento?.confirmado || false, valorParcela: pagamento?.valorParcela ?? null,
    totalCobrado: pagamento?.totalCobrado ?? null, pagamentoComJuros: pagamento?.comJuros || false,
    itens: itens.map(item => ({
      tipo: item.tipo, produtoId: item.produtoId == null ? null : String(item.produtoId),
      nome: item.nome, categoria: item.categoria, detalhe: item.detalhe,
      servico: item.tipo === "servico" ? item.nome : null,
      tipoVeiculo: item.servico?.tipoVeiculo || veiculo?.tipo || null,
      area: item.servico?.area || null, configuracaoValor: item.servico?.valor || null,
      quantidade: item.quantidade, preco: item.preco
    }))
  };
  const resposta = await requisicao(id ? "/vendas/" + idNumerico(id) : "/vendas", {
    method: id ? "PUT" : "POST", body: JSON.stringify(corpo)
  });
  if (!resposta?.id) throw new Error("Resposta incompleta do servidor. Consulte o histórico antes de repetir a operação.");
  return vendaDoServidor(resposta);
}
export async function listarVendas() {
  try {
    const dados = await requisicao("/vendas");
    return { vendas: (Array.isArray(dados) ? dados : []).map(vendaDoServidor), servidorDisponivel: true };
  } catch (erro) {
    return { vendas: [], servidorDisponivel: false, erro: erro.message };
  }
}
export async function obterVenda(id) {
  try { return vendaDoServidor(await requisicao("/vendas/" + idNumerico(id))); }
  catch (erro) {
    if (erro.status === 404) erro.codigo = "VENDA_NAO_ENCONTRADA";
    throw erro;
  }
}
export async function proximoNumeroPedido() {
  const dados = await requisicao("/vendas");
  return numeroPedido((Array.isArray(dados) ? dados : []).reduce((m, v) => Math.max(m, Number(v.id)), 0) + 1);
}
export async function obterOrcamento(id, usuario) {
  validarUsuario(usuario);
  const venda = await obterVenda(id);
  if (venda.status !== "orcamento" && venda.status !== "rascunho") throw new Error("Orçamento não encontrado.");
  return venda;
}
export async function salvarOrcamento(dados, usuario) {
  const codigo = dados.id ? undefined : globalThis.crypto.randomUUID();
  return enviar(dados, usuario, "orcamento", { id: dados.id, codigo });
}
export async function salvarRascunho(dados, usuario) {
  const codigo = dados.id ? undefined : globalThis.crypto.randomUUID();
  return enviar(dados, usuario, "rascunho", { id: dados.id, codigo });
}
export async function excluirOrcamento(id, usuario) {
  validarUsuario(usuario);
  await requisicao("/vendas/" + idNumerico(id) + "?usuarioId=" + encodeURIComponent(usuario.id), { method: "DELETE" });
}
export async function registrarVenda(dados, usuario) {
  if (!dados?.operacaoId) throw new Error("Identificador da operação ausente.");
  const itens = normalizarItens(dados.itens, await listarProdutos(), true);
  const totais = calcularTotais(itens, dados.desconto);
  const pagamento = prepararPagamento(dados.pagamento, totais.total);
  const status = pagamento.confirmado ? "finalizada" : "aguardando_pagamento";
  return enviar(dados, usuario, status, { codigo: dados.operacaoId, pagamento });
}
export async function registrarPagamento(id, usuario) {
  validarUsuario(usuario);
  const resposta = await requisicao("/vendas/" + idNumerico(id) + "/pagamento", {
    method: "POST", body: JSON.stringify({ usuarioId: String(usuario.id) })
  });
  if (!resposta?.id || resposta.status !== "finalizada" || resposta.pagamentoConfirmado !== true)
    throw new Error("O servidor não confirmou o pagamento. Consulte o histórico antes de tentar novamente.");
  return vendaDoServidor(resposta);
}
