import { useEffect, useMemo, useRef, useState } from "react";
import { codigoProduto, salvarOrcamento, salvarRascunho } from "../../vendas/model/vendasModel";
import { centavos, lerValor, normalizar, novoId } from "../view/utilitarios";

export const LIMITE_CATALOGO = 8;

export function useEtapaItensViewModel({ estado, atualizar, produtos, carregando, usuario, numero, totais, onAviso }) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const [modal, setModal] = useState(null);
  const [mostrarObservacao, setMostrarObservacao] = useState(Boolean(estado.observacao));
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState(null);
  const buscaRef = useRef(null);
  const { itens } = estado;

  useEffect(() => {
    const atalho = evento => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        buscaRef.current?.focus();
      }
    };
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  const categorias = useMemo(() => [...new Set(produtos.map(p => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")), [produtos]);
  const disponiveis = produtos.filter(p => p.quantidade > 0).length;
  const filtrados = useMemo(() => {
    const termo = normalizar(busca.trim());
    return produtos.filter(p => (!categoria || p.categoria === categoria)
      && (!termo || normalizar([p.nome, p.categoria, p.marca, codigoProduto(p)].join(" ")).includes(termo)));
  }, [produtos, busca, categoria]);
  const visiveis = mostrarTodos || busca || categoria ? filtrados : filtrados.slice(0, LIMITE_CATALOGO);

  function limparMensagem() { setMensagem(null); onAviso(""); }
  const noCarrinho = produtoId => itens.find(i => i.tipo === "produto" && i.produtoId === produtoId);

  function alternarProduto(produto) {
    limparMensagem();
    const existente = noCarrinho(produto.id);
    if (existente) { atualizar({ itens: itens.filter(i => i.id !== existente.id) }); return; }
    if (produto.quantidade < 1) return;
    atualizar({ itens: [...itens, { id: novoId(), tipo: "produto", produtoId: produto.id, codigo: codigoProduto(produto), nome: produto.nome, detalhe: codigoProduto(produto) + (produto.marca ? " · " + produto.marca : ""), categoria: produto.categoria, unidade: produto.unidade, quantidade: 1, preco: produto.preco }] });
  }
  function alterarQuantidade(item, delta) {
    limparMensagem();
    const estoque = produtos.find(p => p.id === item.produtoId)?.quantidade ?? item.quantidade;
    const quantidade = Math.min(Math.max(1, item.quantidade + delta), item.tipo === "produto" ? estoque : 99);
    atualizar({ itens: itens.map(i => (i.id === item.id ? { ...i, quantidade } : i)) });
  }
  const remover = item => { limparMensagem(); atualizar({ itens: itens.filter(i => i.id !== item.id) }); };

  // ----- Serviço (digitado pelo vendedor) -----
  const servico = { nome: "", area: "", preco: "", ...estado.servico };
  const [tentouServico, setTentouServico] = useState(false);
  const precoServico = lerValor(servico.preco);
  const nomeServicoValido = servico.nome.trim().length >= 2;
  const precoServicoValido = servico.preco.trim() !== "" && Number.isFinite(precoServico) && precoServico > 0 && precoServico <= 100000;
  const mudarServico = campo => evento => {
    limparMensagem();
    const valor = campo === "preco" ? evento.target.value.replace(/[^\d.,]/g, "") : evento.target.value;
    atualizar(atual => ({ servico: { nome: "", area: "", preco: "", ...atual.servico, [campo]: valor } }));
  };
  function adicionarServico(evento) {
    evento.preventDefault();
    setTentouServico(true);
    if (!nomeServicoValido || !precoServicoValido) return;
    limparMensagem();
    const area = servico.area.trim();
    atualizar({
      itens: [...itens, { id: novoId(), tipo: "servico", nome: servico.nome.trim(), detalhe: area, quantidade: 1, preco: centavos(precoServico) / 100, servico: { valor: "", tipoVeiculo: estado.veiculo.tipo?.trim() || "", area } }],
      servico: null
    });
    setTentouServico(false);
  }

  // ----- Orçamento -----
  async function salvar(tipo = "orcamento") {
    if (salvando) return;
    const rascunho = tipo === "rascunho";
    setSalvando(true); limparMensagem();
    try {
      const dados = { id: estado.orcamentoId, cliente: estado.cliente, veiculo: estado.veiculo, itens, desconto: totais.desconto, observacao: estado.observacao };
      const salvo = rascunho ? await salvarRascunho(dados, usuario) : await salvarOrcamento(dados, usuario);
      atualizar({ orcamentoId: salvo.id, orcamentoNumero: salvo.numero });
      const rotulo = rascunho ? "Rascunho" : "Orçamento";
      setMensagem({ tipo: "sucesso", texto: rotulo + " " + salvo.numero + " salvo no banco de dados. Ele aparece em Vendas como “" + rotulo + "”." });
    } catch (erro) {
      setMensagem({ tipo: "erro", texto: erro.message });
    } finally {
      setSalvando(false);
    }
  }

  const { subtotal, descontoValido, total } = totais;
  const cliente = estado.cliente;
  const veiculo = estado.veiculo;
  const temCliente = Boolean(cliente.nome || cliente.telefone);
  const temVeiculo = Boolean(veiculo.modelo || veiculo.tipo || veiculo.placa || veiculo.ano || veiculo.cor);
  const pendencia = !itens.length ? "Adicione produtos ou serviços para continuar." : !descontoValido ? "O desconto deve ficar entre zero e o subtotal." : "";

  return { busca, setBusca, categoria, setCategoria, mostrarTodos, setMostrarTodos, modal, setModal, mostrarObservacao, setMostrarObservacao, salvando, mensagem, buscaRef, itens, categorias, disponiveis, filtrados, visiveis, limparMensagem, noCarrinho, alternarProduto, alterarQuantidade, remover, servico, tentouServico, precoServico, nomeServicoValido, precoServicoValido, mudarServico, adicionarServico, salvar, subtotal, descontoValido, total, cliente, veiculo, temCliente, temVeiculo, pendencia };
}
