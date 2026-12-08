import { useEffect, useMemo, useState } from "react";
import { atualizarProduto, cadastrarProduto, listarMovimentacoes, listarProdutos, obterProduto, registrarAjuste, registrarEntrada } from "../model/estoqueModel";
import { useAuth } from "../../../contexts/AuthContext";
import { textos } from "../../../constants/textos";

const itensPorPagina = 5;
const formularioInicial = { nome: "", categoria: "", marca: "", fornecedor: "", quantidade: "", preco: "", minimo: "", unidade: "un.", imagem: null, motivoAjuste: "" };
const movimentoInicial = { quantidade: "", precoUnitario: "", fornecedor: "", observacao: "", motivo: "" };
const novaChave = () => globalThis.crypto.randomUUID();
const tiposImagem = ["image/jpeg", "image/png", "image/webp"];
const tamanhoMaximoImagem = 5 * 1024 * 1024;
const paraFormulario = (produto) => ({ nome: produto.nome, categoria: produto.categoria, marca: produto.marca, fornecedor: produto.fornecedor || "", quantidade: String(produto.quantidade), preco: String(produto.preco), minimo: String(produto.minimo), unidade: produto.unidade, imagem: produto.imagem || null, motivoAjuste: "" });
const normalizarFiltro = (valor) => valor.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const opcoesFiltro = (produtos, campo) => {
  const valores = new Map();
  produtos.forEach(produto => { const valor = produto[campo]?.trim(); if (valor && !valores.has(normalizarFiltro(valor))) valores.set(normalizarFiltro(valor), valor); });
  return [...valores.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
};

/** ViewModel da tela Estoque: estado, regras e chamadas ao Model. A View só exibe. */
export function useEstoqueViewModel() {
  const t = textos.estoque;
  const { usuario } = useAuth();
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [marca, setMarca] = useState("");
  const [status, setStatus] = useState("");
  const [selecionado, setSelecionado] = useState(null);
  const [aba, setAba] = useState("geral");
  const [pagina, setPagina] = useState(1);
  const [modoFormulario, setModoFormulario] = useState(null);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [formularioOriginal, setFormularioOriginal] = useState(formularioInicial);
  const [errosFormulario, setErrosFormulario] = useState({});
  const [salvandoProduto, setSalvandoProduto] = useState(false);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);
  const [sucesso, setSucesso] = useState("");
  // Chave única por abertura do formulário: o backend usa para não registrar a mesma mudança de saldo duas vezes.
  const [chaveFormulario, setChaveFormulario] = useState(null);
  const [modoMovimento, setModoMovimento] = useState(null);
  const [formMovimento, setFormMovimento] = useState(movimentoInicial);
  const [chaveMovimento, setChaveMovimento] = useState(null);
  const [salvandoMovimento, setSalvandoMovimento] = useState(false);
  const [erroMovimento, setErroMovimento] = useState("");
  const [tipoMovimentacao, setTipoMovimentacao] = useState("");
  const [buscaMovimentacao, setBuscaMovimentacao] = useState("");
  const [recarregarMovimentacoes, setRecarregarMovimentacoes] = useState(0);
  const podeCadastrar = ["GERENTE", "FUNCIONARIO", "ADMIN"].includes(usuario?.perfil);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    listarProdutos().then((dados) => {
      if (ativo) { setProdutos([...dados]); setErro(false); }
    }).catch(() => { if (ativo) setErro(true); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  const categorias = useMemo(() => opcoesFiltro(produtos, "categoria"), [produtos]);
  const marcas = useMemo(() => opcoesFiltro(produtos, "marca"), [produtos]);
  useEffect(() => {
    if (categoria && !categorias.includes(categoria)) setCategoria("");
    if (marca && !marcas.includes(marca)) setMarca("");
  }, [categorias, marcas, categoria, marca]);
  const filtrados = useMemo(() => produtos.filter((p) => {
    const q = busca.trim().toLocaleLowerCase("pt-BR");
    const estado = p.quantidade === 0 ? "sem-estoque" : p.quantidade <= p.minimo ? "baixo" : "disponivel";
    return (!q || `${p.nome} ${p.marca} ${p.categoria}`.toLocaleLowerCase("pt-BR").includes(q))
      && (!categoria || normalizarFiltro(p.categoria) === normalizarFiltro(categoria)) && (!marca || normalizarFiltro(p.marca) === normalizarFiltro(marca)) && (!status || estado === status);
  }), [produtos, busca, categoria, marca, status]);
  const paginas = Math.max(1, Math.ceil(filtrados.length / itensPorPagina));
  const visiveis = filtrados.slice((pagina - 1) * itensPorPagina, pagina * itensPorPagina);
  const estoqueTotal = produtos.reduce((total, p) => total + p.preco * p.quantidade, 0);
  const baixos = produtos.filter((p) => p.quantidade > 0 && p.quantidade <= p.minimo).length;
  const semEstoque = produtos.filter((p) => p.quantidade === 0).length;
  const produtoAtual = selecionado ? produtos.find((p) => p.id === selecionado.id) || selecionado : null;
  const [movimentacoes, setMovimentacoes] = useState({ carregando: false, lista: [], erro: "" });
  const idProdutoAtual = produtoAtual?.id;
  const quantidadeAtual = produtoAtual?.quantidade;
  useEffect(() => {
    if (aba !== "movimentacoes" || idProdutoAtual == null) return undefined;
    let ativo = true;
    setMovimentacoes({ carregando: true, lista: [], erro: "" });
    listarMovimentacoes({ produtoId: idProdutoAtual })
      .then(lista => { if (ativo) setMovimentacoes({ carregando: false, lista, erro: "" }); })
      .catch(falha => { if (ativo) setMovimentacoes({ carregando: false, lista: [], erro: falha.message }); });
    return () => { ativo = false; };
  }, [aba, idProdutoAtual, quantidadeAtual, recarregarMovimentacoes]);
  const movimentacoesFiltradas = useMemo(() => movimentacoes.lista.filter(item => {
    const termo = normalizarFiltro(buscaMovimentacao);
    return (!tipoMovimentacao || item.tipo === tipoMovimentacao)
      && (!termo || normalizarFiltro(`${item.produtoNome || ""} ${item.usuarioNome || ""} ${item.motivo || ""} ${item.codigoVenda || ""}`).includes(termo));
  }), [movimentacoes.lista, tipoMovimentacao, buscaMovimentacao]);
  const quantidadeAlterada = modoFormulario === "editar" && formulario.quantidade !== "" && Number(formulario.quantidade) !== Number(formularioOriginal.quantidade);
  const abas = [{ id: "geral", label: t.geral }, { id: "movimentacoes", label: t.movimentacoes }, { id: "fornecedores", label: t.fornecedores }];

  function estadoProduto(produto) {
    if (produto.quantidade === 0) return { texto: "Sem estoque", variante: "erro" };
    if (produto.quantidade <= produto.minimo) return { texto: "Estoque baixo", variante: "alerta" };
    return { texto: "Disponível", variante: "sucesso" };
  }
  const formularioAlterado = modoFormulario === "editar" && JSON.stringify(formulario) !== JSON.stringify(formularioOriginal);
  function descartarFormulario() {
    setModoFormulario(null); setFormulario(formularioInicial); setFormularioOriginal(formularioInicial); setErrosFormulario({}); setConfirmarDescarte(false);
  }
  function fecharFormulario() {
    if (salvandoProduto) return;
    if (formularioAlterado) { setConfirmarDescarte(true); return; }
    descartarFormulario();
  }
  function abrirNovoProduto() { setSucesso(""); setFormulario(formularioInicial); setFormularioOriginal(formularioInicial); setChaveFormulario(novaChave()); setModoFormulario("novo"); }
  function abrirEditarProduto() {
    if (!produtoAtual) return;
    const dados = paraFormulario(produtoAtual);
    setSucesso(""); setFormulario(dados); setFormularioOriginal(dados); setErrosFormulario({}); setChaveFormulario(novaChave()); setModoFormulario("editar");
  }
  function alterarCampo(campo, valor) { setFormulario(atual => ({ ...atual, [campo]: valor })); setErrosFormulario(atual => ({ ...atual, [campo]: "", geral: "" })); }
  function validarFormulario() {
    const erros = {};
    if (!formulario.nome.trim()) erros.nome = "Informe o nome do produto.";
    if (!formulario.categoria.trim()) erros.categoria = "Informe a categoria.";
    else if (formulario.categoria.trim().length > 80) erros.categoria = "A categoria deve ter no máximo 80 caracteres.";
    if (!formulario.marca.trim()) erros.marca = "Informe a marca.";
    else if (formulario.marca.trim().length > 80) erros.marca = "A marca deve ter no máximo 80 caracteres.";
    if (formulario.fornecedor.trim().length > 100) erros.fornecedor = "O fornecedor deve ter no máximo 100 caracteres.";
    if (!/^\d+$/.test(formulario.quantidade)) erros.quantidade = "Informe uma quantidade inteira não negativa.";
    if (formulario.preco === "" || !Number.isFinite(Number(formulario.preco)) || Number(formulario.preco) < 0) erros.preco = "Informe um preço não negativo.";
    if (!/^\d+$/.test(formulario.minimo)) erros.minimo = "Informe um estoque mínimo inteiro não negativo.";
    if (quantidadeAlterada && !formulario.motivoAjuste.trim()) erros.motivoAjuste = "Informe o motivo da alteração da quantidade.";
    else if (formulario.motivoAjuste.trim().length > 200) erros.motivoAjuste = "O motivo deve ter no máximo 200 caracteres.";
    return erros;
  }
  function selecionarImagem(evento) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    if (!tiposImagem.includes(arquivo.type)) { setErrosFormulario(atual => ({ ...atual, imagem: "Use uma imagem JPG, PNG ou WebP." })); evento.target.value = ""; return; }
    if (arquivo.size > tamanhoMaximoImagem) { setErrosFormulario(atual => ({ ...atual, imagem: "A imagem deve ter no máximo 5 MB." })); evento.target.value = ""; return; }
    // Guarda a imagem em base64 (data URL), formato que o backend armazena.
    const leitor = new FileReader();
    leitor.onload = () => alterarCampo("imagem", leitor.result);
    leitor.onerror = () => setErrosFormulario(atual => ({ ...atual, imagem: "Não foi possível ler a imagem." }));
    leitor.readAsDataURL(arquivo);
  }
  async function salvarProduto(evento) {
    evento.preventDefault();
    if (salvandoProduto) return;
    const erros = validarFormulario();
    if (Object.keys(erros).length) { setErrosFormulario(erros); return; }
    setSalvandoProduto(true);
    try {
      const dadosFormulario = { ...formulario, quantidade: Number(formulario.quantidade), preco: Number(formulario.preco), minimo: Number(formulario.minimo) };
      const operacao = { usuarioId: Number(usuario?.id), chaveOperacao: chaveFormulario, motivoAjuste: quantidadeAlterada ? formulario.motivoAjuste.trim() : null };
      const produto = modoFormulario === "editar" ? await atualizarProduto(produtoAtual.id, dadosFormulario, operacao) : await cadastrarProduto(dadosFormulario, operacao);
      const dados = await listarProdutos();
      setProdutos([...dados]); setSelecionado(produto); setAba("geral"); setPagina(1); setBusca(""); setCategoria(""); setMarca(""); setStatus("");
      descartarFormulario(); setSucesso(modoFormulario === "editar" ? "Produto atualizado com sucesso." : "Produto cadastrado com sucesso.");
    } catch (e) { setErrosFormulario(atual => ({ ...atual, geral: e.message || "Não foi possível cadastrar o produto." })); }
    finally { setSalvandoProduto(false); }
  }

  function abrirMovimento(tipo) {
    if (!produtoAtual) return;
    setSucesso(""); setErroMovimento(""); setChaveMovimento(novaChave()); setModoMovimento(tipo);
    setFormMovimento({ ...movimentoInicial, quantidade: tipo === "ajuste" ? String(produtoAtual.quantidade) : "", fornecedor: produtoAtual.fornecedor || "" });
  }
  function fecharMovimento() { if (!salvandoMovimento) setModoMovimento(null); }
  function alterarMovimento(campo, valor) { setFormMovimento(atual => ({ ...atual, [campo]: valor })); setErroMovimento(""); }
  async function salvarMovimento(evento) {
    evento.preventDefault();
    if (salvandoMovimento || !produtoAtual) return;
    setSalvandoMovimento(true); setErroMovimento("");
    try {
      const comum = { produtoId: produtoAtual.id, usuarioId: Number(usuario?.id), chaveOperacao: chaveMovimento };
      if (modoMovimento === "entrada") {
        if (!/^\d+$/.test(formMovimento.quantidade) || Number(formMovimento.quantidade) < 1) throw new Error("Informe uma quantidade positiva.");
        if (formMovimento.precoUnitario === "" || !Number.isFinite(Number(formMovimento.precoUnitario)) || Number(formMovimento.precoUnitario) < 0) throw new Error("Informe o preço unitário da entrada.");
        await registrarEntrada({ ...comum, quantidade: Number(formMovimento.quantidade), precoUnitario: Number(formMovimento.precoUnitario), fornecedor: formMovimento.fornecedor.trim() || null, observacao: formMovimento.observacao.trim() || null });
      } else {
        if (!/^\d+$/.test(formMovimento.quantidade)) throw new Error("Informe uma quantidade inteira não negativa.");
        if (!formMovimento.motivo.trim()) throw new Error("Informe o motivo do ajuste.");
        await registrarAjuste({ ...comum, quantidadeNova: Number(formMovimento.quantidade), motivo: formMovimento.motivo.trim() });
      }
      const produto = await obterProduto(produtoAtual.id);
      if (produto) { setProdutos(anteriores => anteriores.map(item => item.id === produto.id ? produto : item)); setSelecionado(produto); }
      setRecarregarMovimentacoes(valor => valor + 1);
      setModoMovimento(null); setChaveMovimento(null);
      setSucesso(modoMovimento === "entrada" ? "Entrada registrada no estoque." : "Ajuste registrado no estoque.");
    } catch (falha) { setErroMovimento(falha.message || "Não foi possível registrar a movimentação."); }
    finally { setSalvandoMovimento(false); }
  }

  return { t, produtos, carregando, erro, busca, setBusca, categoria, setCategoria, marca, setMarca, status, setStatus, setSelecionado, aba, setAba, pagina, setPagina, modoFormulario, formulario, errosFormulario, salvandoProduto, confirmarDescarte, setConfirmarDescarte, sucesso, podeCadastrar, categorias, marcas, paginas, visiveis, estoqueTotal, baixos, semEstoque, produtoAtual, movimentacoes, abas, estadoProduto, descartarFormulario, fecharFormulario, abrirNovoProduto, abrirEditarProduto, alterarCampo, selecionarImagem, salvarProduto, quantidadeAlterada, movimentacoesFiltradas, tipoMovimentacao, setTipoMovimentacao, buscaMovimentacao, setBuscaMovimentacao, recarregarHistorico: () => setRecarregarMovimentacoes(valor => valor + 1), modoMovimento, formMovimento, salvandoMovimento, erroMovimento, abrirMovimento, fecharMovimento, alterarMovimento, salvarMovimento };
}
