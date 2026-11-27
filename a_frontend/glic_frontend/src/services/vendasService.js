import { requisicao } from "./api";

const idApi = id => {
  const match = String(id ?? "").match(/(?:V-)?(\d+)/i);
  if (!match) throw new Error("Identificador da venda invÃ¡lido.");
  return Number(match[1]);
};

function vendaDaApi(venda) {
  const itens = (venda?.itens || []).map(item => ({
    id: item.id,
    produtoId: item.produtoId == null ? null : `p-${String(item.produtoId).padStart(3, "0")}`,
    nome: item.produtoNome || item.servicoNome || "Item da venda",
    quantidade: item.quantidade,
    preco: item.precoUnitario,
    total: item.subtotal,
    categoria: item.categoria || "",
    servicoId: item.servicoId == null ? null : `s-${item.servicoId}`,
    unidade: "un.",
    configuracao: { servico: item.servicoNome || "", tipoVeiculo: item.tipoVeiculo || venda.tipoVeiculo || "", area: item.area || venda.areaAplicacao || "" }
  }));
  return {
    id: `V-${String(venda.id).padStart(4, "0")}`,
    dbId: venda.id,
    data: venda.data,
    itens,
    subtotal: itens.reduce((soma, item) => soma + Number(item.total || 0), 0),
    desconto: Number(venda.desconto || 0),
    total: Number(venda.valorTotal || 0),
    status: venda.status === "ORCAMENTO" ? "orcamento" : "finalizada",
    pagamento: venda.formaPagamento || null,
    cliente: venda.cliente || null,
    telefoneCliente: venda.telefoneCliente || null,
    veiculo: venda.veiculo || null,
    placa: venda.placa || null,
    configuracao: { servico: "", tipoVeiculo: venda.tipoVeiculo || "", area: venda.areaAplicacao || "" },
    usuarioId: venda.usuarioId == null ? null : String(venda.usuarioId),
    usuarioNome: venda.usuarioNome || null
  };
}

function corpoVenda(itens, desconto, dados = {}, status) {
  return {
    status,
    desconto: Number(desconto),
    pagamento: status === "FINALIZADA" ? dados.pagamento : null,
    cliente: dados.cliente || null,
    telefoneCliente: dados.telefoneCliente || null,
    veiculo: dados.veiculo || null,
    placa: dados.placa || null,
    tipoVeiculo: dados.configuracao?.tipoVeiculo || dados.tipoVeiculo || null,
    areaAplicacao: dados.configuracao?.area || dados.areaAplicacao || null,
    itens: itens.map(item => ({
      produtoId: item.produtoId == null ? null : String(item.produtoId).replace(/^p-/, ""),
      servicoId: item.servicoId == null ? null : String(item.servicoId).replace(/^s-/, ""),
      nome: item.nome,
      categoria: item.categoria || "Serviços",
      quantidade: Number(item.quantidade),
      preco: Number(item.preco),
      servico: item.configuracao?.servico || "",
      tipoVeiculo: dados.configuracao?.tipoVeiculo || item.configuracao?.tipoVeiculo || "",
      area: dados.configuracao?.area || item.configuracao?.area || ""
    }))
  };
}

export async function listarVendas() {
  return ((await requisicao("/vendas")) || []).map(vendaDaApi);
}

export async function obterVenda(id) {
  const venda = (await requisicao("/vendas"))?.find(item => Number(item.id) === idApi(id));
  if (!venda) {
    const erro = new Error("Venda ou orÃ§amento nÃ£o encontrado.");
    erro.codigo = "VENDA_NAO_ENCONTRADA";
    throw erro;
  }
  return vendaDaApi(venda);
}

export async function obterRascunho(id) {
  const venda = await obterVenda(id);
  if (venda.status !== "orcamento") throw new Error("Esta operaÃ§Ã£o nÃ£o Ã© um orÃ§amento disponÃ­vel para ediÃ§Ã£o.");
  return venda;
}

export async function salvarRascunho(dados) {
  const resposta = await requisicao("/vendas", { method: "POST", body: JSON.stringify(corpoVenda(dados.itens, dados.desconto, dados, "ORCAMENTO")) });
  return vendaDaApi(resposta);
}

export async function registrarVenda(itens, _usuario, desconto = 0, opcoes = {}) {
  const resposta = await requisicao("/vendas", { method: "POST", body: JSON.stringify(corpoVenda(itens, desconto, opcoes, "FINALIZADA")) });
  return vendaDaApi(resposta);
}
