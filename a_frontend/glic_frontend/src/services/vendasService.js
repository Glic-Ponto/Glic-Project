import { vendasMock } from "../mocks/vendas";
import { produtosMock, movimentacoesMock } from "../mocks/estoque";
import { receitasMock } from "../mocks/financeiro";
import { atrasoMock, requisicao } from "./api";
import { aplicarBaixaEstoque } from "./estoqueService";
import { registrarReceitaVenda } from "./financeiroService";
import { tiposServico, tiposVeiculo, areasAplicacao, statusVenda, formasPagamento, maximoParcelas, maximoSemJuros } from "../constants/vendas";

const copiar = (valor) => structuredClone(valor);
const centavos = (valor) => Math.round(valor * 100);
const numeroValido = valor => typeof valor === "number" || (typeof valor === "string" && valor.trim() !== "") ? Number(valor) : NaN;
const operacoes = new Map();
const proximoId = () => "V-" + String(Math.max(0, ...vendasMock.map(v => Number(v.id?.replace(/^V-/, "")) || 0)) + 1).padStart(4, "0");

function validarUsuario(usuario) {
  if (!usuario?.id || !["FUNCIONARIO", "GERENTE", "ADMIN"].includes(usuario.perfil)) throw new Error("Somente funcionários e gestores podem registrar vendas.");
}
// Serviço e veículo são digitados livremente na Nova venda (as listas servem de sugestão).
const camposLivres = new Set(["servico", "tipoVeiculo"]);
function configurar(valor = {}) {
  const resultado = {};
  for (const [chave, opcoes] of [["servico", tiposServico], ["tipoVeiculo", tiposVeiculo], ["area", areasAplicacao]]) {
    const texto = typeof valor?.[chave] === "string" ? valor[chave].trim() : "";
    resultado[chave] = texto;
    if (!texto) continue;
    if (camposLivres.has(chave) ? texto.length > 80 : !opcoes.includes(texto)) throw new Error("Configuração da venda inválida.");
  }
  return resultado;
}
function prepararPagamento(pagamento) {
  if (pagamento == null) return { pagamento: null, codigo: null };
  const forma = formasPagamento.find(f => f.valor === pagamento.forma);
  if (!forma) throw new Error("Selecione a forma de pagamento.");
  if (forma.valor !== "CREDITO") return { pagamento: forma.rotulo, codigo: forma.valor };
  const parcelas = Number(pagamento.parcelas);
  if (!Number.isSafeInteger(parcelas) || parcelas < 1 || parcelas > maximoParcelas) throw new Error("Selecione de 1x a " + maximoParcelas + "x no crédito.");
  return { pagamento: forma.rotulo + " " + parcelas + "x" + (parcelas > maximoSemJuros ? " (com juros)" : " (sem juros)"), codigo: forma.valor + " " + parcelas + "X" };
}
function dataDaVenda(valor, agora = new Date()) {
  if (!valor) return agora;
  const [ano, mes, dia] = String(valor).split("-").map(Number);
  const data = new Date(ano, mes - 1, dia, agora.getHours(), agora.getMinutes(), agora.getSeconds());
  if (!Number.isInteger(ano) || Number.isNaN(data.getTime()) || data.getDate() !== dia) throw new Error("Informe uma data de venda válida.");
  if (data > agora) throw new Error("A data da venda não pode estar no futuro.");
  return data;
}
const dataHoraLocal = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "T" + [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, "0")).join(":");
function preparar(itens, desconto, configuracao, rascunho) {
  if (!Array.isArray(itens) || (!rascunho && !itens.length)) throw new Error("Adicione ao menos um item para finalizar a venda.");
  const normalizados = itens.map((item, indice) => {
    const produto = produtosMock.find(p => p.id === item?.produtoId);
    const quantidade = numeroValido(item?.quantidade), preco = numeroValido(item?.preco);
    if (!produto || !Number.isSafeInteger(quantidade) || quantidade < 1 || item.preco === "" || item.preco == null || !Number.isFinite(preco) || preco < 0 || !Number.isSafeInteger(centavos(preco) * quantidade)) {
      throw new Error("A venda contém produto, quantidade ou preço inválido.");
    }
    if (centavos(preco) !== centavos(produto.preco)) throw new Error("Confira o preço atual de " + produto.nome + " antes de continuar.");
    return { id: item.id || "item-" + indice, produtoId: produto.id, nome: produto.nome, categoria: produto.categoria, unidade: produto.unidade, quantidade, preco: centavos(preco) / 100, total: centavos(preco) * quantidade / 100, configuracao: configurar(item.configuracao) };
  });
  const subtotalCentavos = normalizados.reduce((s, item) => s + centavos(item.total), 0);
  const numero = numeroValido(desconto);
  if (!Number.isSafeInteger(subtotalCentavos) || desconto == null || desconto === "" || !Number.isFinite(numero) || numero < 0 || numero > subtotalCentavos / 100) throw new Error("Informe um desconto entre zero e o subtotal.");
  const descontoCentavos = centavos(numero);
  return { itens: normalizados, subtotal: subtotalCentavos / 100, desconto: descontoCentavos / 100, total: (subtotalCentavos - descontoCentavos) / 100, configuracao: configurar(configuracao) };
}
function encontrar(id, usuario) {
  if (!id) return null;
  const venda = vendasMock.find(v => v.id === id);
  if (!venda) throw new Error("Rascunho não encontrado. Os dados mock são reiniciados ao recarregar a página.");
  if (venda.usuarioId !== usuario.id) throw new Error("Este rascunho pertence a outro funcionário.");
  return venda;
}
function chaveOperacao(operacaoId, usuario) {
  if (typeof operacaoId !== "string" || !operacaoId.trim()) throw new Error("Identificador da operação ausente. Inicie uma nova venda.");
  return usuario.id + ":" + operacaoId;
}
export async function listarVendas() {
  await atrasoMock();
  return copiar([...vendasMock].sort((a, b) => new Date(b.data) - new Date(a.data)));
}
export async function obterVenda(id) {
  await atrasoMock();
  const venda = vendasMock.find(item => item.id === id);
  if (!venda) {
    const erro = new Error("Venda não encontrada.");
    erro.codigo = "VENDA_NAO_ENCONTRADA";
    throw erro;
  }
  return copiar(venda);
}
export async function obterRascunho(id, usuario) {
  validarUsuario(usuario);
  await atrasoMock();
  const venda = encontrar(id, usuario);
  if (!venda || statusVenda(venda) !== "rascunho") throw new Error("Esta venda não é um rascunho disponível para edição.");
  return copiar(venda);
}
export async function salvarRascunho(dados, usuario) {
  validarUsuario(usuario);
  const chave = chaveOperacao(dados.operacaoId, usuario);
  await atrasoMock();
  const existente = encontrar(dados.id, usuario) || vendasMock.find(v => v.operacaoId === dados.operacaoId && v.usuarioId === usuario.id);
  if (operacoes.has(chave) || (existente && statusVenda(existente) !== "rascunho")) throw new Error("Esta venda já foi finalizada.");
  const valores = preparar(dados.itens, dados.desconto, dados.configuracao, true);
  const rascunho = { ...existente, ...valores, id: existente?.id || proximoId(), operacaoId: dados.operacaoId, status: "rascunho", data: new Date().toISOString(), usuarioId: usuario.id, usuarioNome: usuario.nome, cliente: existente?.cliente ?? null, veiculo: existente?.veiculo ?? null, pagamento: existente?.pagamento ?? null, dataVenda: dados.dataVenda ?? existente?.dataVenda ?? null, pagamentoSelecao: dados.pagamento ?? existente?.pagamentoSelecao ?? null };
  if (existente) vendasMock[vendasMock.indexOf(existente)] = rascunho;
  else vendasMock.push(rascunho);
  return copiar(rascunho);
}
export async function registrarVenda(itens, usuario, desconto = 0, opcoes = {}) {
  validarUsuario(usuario);
  const chave = chaveOperacao(opcoes.operacaoId, usuario);
  await atrasoMock();
  if (operacoes.has(chave)) return copiar(operacoes.get(chave));
  const existente = encontrar(opcoes.rascunhoId, usuario) || vendasMock.find(v => v.operacaoId === opcoes.operacaoId && v.usuarioId === usuario.id);
  if (existente && statusVenda(existente) !== "rascunho") return copiar(existente);
  const valores = preparar(itens, desconto, opcoes.configuracao, false);
  const { pagamento, codigo: codigoPagamento } = prepararPagamento(opcoes.pagamento);
  const data = dataDaVenda(opcoes.dataVenda);
  const venda = { ...existente, ...valores, id: existente?.id || proximoId(), operacaoId: opcoes.operacaoId, status: "finalizada", data: data.toISOString(), usuarioId: usuario.id, usuarioNome: usuario.nome, cliente: existente?.cliente ?? null, veiculo: existente?.veiculo ?? null, pagamento: pagamento ?? existente?.pagamento ?? null, pagamentoSelecao: opcoes.pagamento ?? null, dataVenda: opcoes.dataVenda ?? null };
  const quantidades = produtosMock.map(p => p.quantidade);
  const movimentosAntes = movimentacoesMock.length, receitasAntes = receitasMock.length;
  const indiceExistente = existente ? vendasMock.indexOf(existente) : -1;
  try {
    aplicarBaixaEstoque(venda.itens, venda.id);
    registrarReceitaVenda(venda);
    if (existente) vendasMock[indiceExistente] = venda;
    else vendasMock.push(venda);

    // Aguarda a API: se o backend recusar a venda, nada fica registrado localmente.
    try {
      await requisicao("/vendas", {
        method: "POST",
        body: JSON.stringify({
          codigo: venda.id,
          status: "finalizada",
          data: dataHoraLocal(data),
          desconto: venda.desconto,
          usuarioId: venda.usuarioId,
          usuarioNome: venda.usuarioNome,
          cliente: venda.cliente,
          veiculo: venda.veiculo,
          pagamento: codigoPagamento ?? venda.pagamento,
          itens: venda.itens.map(i => ({
            produtoId: i.produtoId,
            nome: i.nome,
            categoria: i.categoria,
            servico: i.configuracao?.servico || "",
            tipoVeiculo: i.configuracao?.tipoVeiculo || "",
            area: i.configuracao?.area || "",
            quantidade: i.quantidade,
            preco: i.preco
          }))
        })
      });
    } catch (erroApi) {
      const erro = new Error(erroApi.status ? "O servidor recusou a venda (HTTP " + erroApi.status + "). Nada foi registrado; revise os dados e tente novamente." : "Não foi possível conectar ao servidor. A venda não foi registrada; tente novamente.");
      erro.causa = erroApi;
      throw erro;
    }

    operacoes.set(chave, copiar(venda));
    return copiar(venda);
  } catch (erro) {
    produtosMock.forEach((p, i) => { p.quantidade = quantidades[i]; });
    movimentacoesMock.splice(movimentosAntes);
    receitasMock.splice(receitasAntes);
    if (existente) vendasMock[indiceExistente] = existente;
    else { const indice = vendasMock.indexOf(venda); if (indice !== -1) vendasMock.splice(indice, 1); }
    throw erro;
  }
}
