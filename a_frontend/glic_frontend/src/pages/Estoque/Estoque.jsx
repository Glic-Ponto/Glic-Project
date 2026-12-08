/*
 * TL05: quatro KPIs no topo, busca e filtros acima da lista de produtos,
 * paginação abaixo das linhas e painel de detalhes com abas ao lado.
 * Em telas menores, o painel de detalhes passa a uma gaveta/tela sobre a lista.
 */
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ImagePlus, Package, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import CartaoKpi from "../../components/ui/CartaoKpi/CartaoKpi";
import SeloStatus from "../../components/ui/SeloStatus/SeloStatus";
import Abas from "../../components/ui/Abas/Abas";
import Paginacao from "../../components/ui/Paginacao/Paginacao";
import EstadoVazio from "../../components/ui/EstadoVazio/EstadoVazio";
import Botao from "../../components/ui/Botao/Botao";
import { atualizarProduto, cadastrarProduto, listarProdutos, obterProduto, listarMovimentacoes, registrarEntrada, registrarAjuste } from "../../services/estoqueService";
import { rotas } from "../../constants/rotas";
import { useAuth } from "../../contexts/AuthContext";
import { textos } from "../../constants/textos";
import DialogoVenda from "../../components/vendas/DialogoVenda";
import "./Estoque.css";

const moeda = (valor) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor || 0);
const itensPorPagina = 5;
const formularioInicial = { nome: "", categoria: "", marca: "", fornecedor: "", quantidade: "", preco: "", minimo: "", unidade: "un.", imagem: null, motivoAjuste: "" };
const tiposImagem = ["image/jpeg", "image/png", "image/webp"];
const tamanhoMaximoImagem = 5 * 1024 * 1024;
const paraFormulario = (produto) => ({ nome: produto.nome, categoria: produto.categoria, marca: produto.marca, fornecedor: produto.fornecedor || "", quantidade: String(produto.quantidade), preco: String(produto.preco), minimo: String(produto.minimo), unidade: produto.unidade, imagem: produto.imagem || null, motivoAjuste: "" });
const normalizarFiltro = (valor) => valor.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const opcoesFiltro = (produtos, campo) => {
  const valores = new Map();
  produtos.forEach(produto => { const valor = produto[campo]?.trim(); if (valor && !valores.has(normalizarFiltro(valor))) valores.set(normalizarFiltro(valor), valor); });
  return [...valores.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
};

export default function Estoque() {
  const t = textos.estoque;
  const { usuario } = useAuth();
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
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
  const [chaveFormulario, setChaveFormulario] = useState(null);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [carregandoMov, setCarregandoMov] = useState(false);
  const [erroMov, setErroMov] = useState("");
  const [recarregarMov, setRecarregarMov] = useState(0);
  const [tipoMov, setTipoMov] = useState("");
  const [buscaMov, setBuscaMov] = useState("");
  const [modoMovimento, setModoMovimento] = useState(null);
  const [formMovimento, setFormMovimento] = useState({ quantidade: "", precoUnitario: "", fornecedor: "", observacao: "", motivo: "" });
  const [chaveMovimento, setChaveMovimento] = useState(null);
  const [salvandoMov, setSalvandoMov] = useState(false);
  const [erroSalvarMov, setErroSalvarMov] = useState("");
  const podeCadastrar = ["GERENTE", "FUNCIONARIO", "ADMIN"].includes(usuario?.perfil);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    listarProdutos().then((dados) => {
      if (ativo) { setProdutos([...dados]); setErro(""); }
    }).catch(e => { if (ativo) { setProdutos([]); setSelecionado(null); setErro(e.message); } })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    if (!selecionado?.id || aba !== "movimentacoes") return;
    let ativo = true;
    setCarregandoMov(true);
    setErroMov("");
    Promise.all([listarMovimentacoes({ produtoId: selecionado.id }), obterProduto(selecionado.id)])
      .then(([historico, produto]) => {
        if (!ativo) return;
        setMovimentacoes(historico);
        setProdutos(anteriores => anteriores.map(item => item.id === produto.id ? produto : item));
        setSelecionado(produto);
      }).catch(e => { if (ativo) { setMovimentacoes([]); setErroMov(e.message); } })
      .finally(() => { if (ativo) setCarregandoMov(false); });
    return () => { ativo = false; };
  }, [selecionado?.id, aba, recarregarMov]);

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
  const historicoFiltrado = useMemo(() => movimentacoes.filter(item => {
    const termo = normalizarFiltro(buscaMov);
    return (!tipoMov || item.tipo === tipoMov) && (!termo || normalizarFiltro(`${item.produtoNome} ${item.usuarioNome || ""} ${item.motivo || ""} ${item.codigoVenda || ""}`).includes(termo));
  }), [movimentacoes, tipoMov, buscaMov]);
  const abas = [{ id: "geral", label: t.geral }, { id: "movimentacoes", label: t.movimentacoes }, { id: "fornecedores", label: t.fornecedores }];

  function estadoProduto(produto) {
    if (produto.quantidade === 0) return { texto: "Sem estoque", variante: "erro" };
    if (produto.quantidade <= produto.minimo) return { texto: "Estoque baixo", variante: "alerta" };
    return { texto: "Disponível", variante: "sucesso" };
  }
  const formularioAlterado = modoFormulario === "editar" && JSON.stringify(formulario) !== JSON.stringify(formularioOriginal);
  function descartarFormulario() {
    setModoFormulario(null); setFormulario(formularioInicial); setFormularioOriginal(formularioInicial); setErrosFormulario({}); setConfirmarDescarte(false); setChaveFormulario(null);
  }
  function fecharFormulario() {
    if (salvandoProduto) return;
    if (formularioAlterado) { setConfirmarDescarte(true); return; }
    descartarFormulario();
  }
  function abrirNovoProduto() { setSucesso(""); setFormulario(formularioInicial); setFormularioOriginal(formularioInicial); setChaveFormulario(crypto.randomUUID()); setModoFormulario("novo"); }
  function abrirEditarProduto() {
    if (!produtoAtual) return;
    const dados = paraFormulario(produtoAtual);
    setSucesso(""); setFormulario(dados); setFormularioOriginal(dados); setErrosFormulario({}); setChaveFormulario(crypto.randomUUID()); setModoFormulario("editar");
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
    if (modoFormulario === "editar" && Number(formulario.quantidade) !== Number(formularioOriginal.quantidade) && !formulario.motivoAjuste.trim())
      erros.motivoAjuste = "Informe o motivo da alteração da quantidade.";
    if (formulario.preco === "" || !Number.isFinite(Number(formulario.preco)) || Number(formulario.preco) < 0) erros.preco = "Informe um preço não negativo.";
    if (!/^\d+$/.test(formulario.minimo)) erros.minimo = "Informe um estoque mínimo inteiro não negativo.";
    return erros;
  }
  function selecionarImagem(evento) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    if (!tiposImagem.includes(arquivo.type)) { setErrosFormulario(atual => ({ ...atual, imagem: "Use uma imagem JPG, PNG ou WebP." })); evento.target.value = ""; return; }
    if (arquivo.size > tamanhoMaximoImagem) { setErrosFormulario(atual => ({ ...atual, imagem: "A imagem deve ter no máximo 5 MB." })); evento.target.value = ""; return; }
    const leitor = new FileReader();
    leitor.onload = () => alterarCampo("imagem", String(leitor.result || ""));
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
      const dadosFormulario = { ...formulario, quantidade: Number(formulario.quantidade), preco: Number(formulario.preco), minimo: Number(formulario.minimo), usuarioId: usuario?.id, chaveOperacao: chaveFormulario };
      const produto = modoFormulario === "editar" ? await atualizarProduto(produtoAtual.id, dadosFormulario) : await cadastrarProduto(dadosFormulario);
      setProdutos(anteriores => modoFormulario === "editar" ? anteriores.map(item => item.id === produto.id ? produto : item) : [...anteriores, produto]);
      setSelecionado(produto); setAba("geral"); setPagina(1); setBusca(""); setCategoria(""); setMarca(""); setStatus("");
      descartarFormulario(); setSucesso(modoFormulario === "editar" ? "Produto atualizado com sucesso." : "Produto cadastrado com sucesso.");
    } catch (e) { setErrosFormulario(atual => ({ ...atual, geral: e.message || "Não foi possível cadastrar o produto." })); }
    finally { setSalvandoProduto(false); }
  }

  function abrirMovimento(tipo) {
    setErroSalvarMov(""); setChaveMovimento(crypto.randomUUID()); setModoMovimento(tipo);
    setFormMovimento({ quantidade: tipo === "ajuste" ? String(produtoAtual.quantidade) : "", precoUnitario: "", fornecedor: produtoAtual.fornecedor || "", observacao: "", motivo: "" });
  }
  async function salvarMovimento(evento) {
    evento.preventDefault();
    if (salvandoMov || !produtoAtual) return;
    setSalvandoMov(true); setErroSalvarMov("");
    try {
      const comum = { produtoId: produtoAtual.id, usuarioId: Number(usuario?.id), chaveOperacao: chaveMovimento };
      if (modoMovimento === "entrada") {
        if (!/^\d+$/.test(formMovimento.quantidade) || Number(formMovimento.quantidade) < 1) throw new Error("Informe uma quantidade positiva.");
        if (formMovimento.precoUnitario === "" || !Number.isFinite(Number(formMovimento.precoUnitario)) || Number(formMovimento.precoUnitario) < 0) throw new Error("Informe o preço unitário da entrada.");
        await registrarEntrada({ ...comum, quantidade: Number(formMovimento.quantidade), precoUnitario: Number(formMovimento.precoUnitario), fornecedor: formMovimento.fornecedor, observacao: formMovimento.observacao });
      } else {
        if (!/^\d+$/.test(formMovimento.quantidade)) throw new Error("Informe uma quantidade inteira não negativa.");
        if (!formMovimento.motivo.trim()) throw new Error("Informe o motivo do ajuste.");
        await registrarAjuste({ ...comum, quantidadeNova: Number(formMovimento.quantidade), motivo: formMovimento.motivo.trim() });
      }
      const produto = await obterProduto(produtoAtual.id);
      setProdutos(anteriores => anteriores.map(item => item.id === produto.id ? produto : item));
      setSelecionado(produto); setRecarregarMov(valor => valor + 1);
      setModoMovimento(null); setChaveMovimento(null);
      setSucesso(modoMovimento === "entrada" ? "Entrada registrada no estoque." : "Ajuste registrado no estoque.");
    } catch (e) { setErroSalvarMov(e.message || "Não foi possível registrar a movimentação."); }
    finally { setSalvandoMov(false); }
  }

  return <section className="pagina-estoque" aria-labelledby="titulo-pagina">
    <div className="estoque__kpis">
      <CartaoKpi titulo={t.produtosCadastrados} valor={String(produtos.length)} carregando={carregando} />
      <CartaoKpi titulo={t.estoqueTotal} valor={moeda(estoqueTotal)} carregando={carregando} />
      <CartaoKpi titulo={t.estoqueBaixo} valor={String(baixos)} carregando={carregando} />
      <CartaoKpi titulo={t.semEstoque} valor={String(semEstoque)} carregando={carregando} />
    </div>
    {podeCadastrar && <div className="estoque__acoes-topo"><Botao variante="primario" className="estoque__novo" onClick={abrirNovoProduto}><Plus size={16} aria-hidden="true" />{t.novoProduto}</Botao></div>}
    {erro && <div className="estoque__erro" role="alert" aria-live="assertive"><AlertCircle aria-hidden="true" />{erro}<Botao variante="secundario" onClick={() => { setCarregando(true); listarProdutos().then(dados => { setProdutos(dados); setErro(""); }).catch(e => setErro(e.message)).finally(() => setCarregando(false)); }}>Tentar novamente</Botao></div>}
    {sucesso && <div className="estoque__sucesso" role="status">{sucesso}</div>}
    <div className="estoque__corpo">
      <section className="estoque__lista" aria-label="Lista de produtos">
        <div className="estoque__filtros">
          <label className="estoque__busca"><span>{t.buscarProduto}</span><Search aria-hidden="true" /><input type="search" placeholder={t.buscarProduto} value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} /></label>
          <label><span>{t.categoria}</span><select value={categoria} onChange={(e) => { setCategoria(e.target.value); setPagina(1); }}><option value="">{t.categoria}</option>{categorias.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label><span>{t.marca}</span><select value={marca} onChange={(e) => { setMarca(e.target.value); setPagina(1); }}><option value="">{t.marca}</option>{marcas.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label><span>{t.status}</span><select value={status} onChange={(e) => { setStatus(e.target.value); setPagina(1); }}><option value="">{t.status}</option><option value="disponivel">Disponível</option><option value="baixo">Estoque baixo</option><option value="sem-estoque">Sem estoque</option></select></label>
        </div>
        {carregando ? <div className="estoque__linhas-esqueleto" aria-label="Carregando produtos" /> : visiveis.length ? <ul className="estoque__produtos">
          {visiveis.map((produto) => {
            const estado = estadoProduto(produto);
            return <li key={produto.id}><button type="button" className={`estoque__produto ${produtoAtual?.id === produto.id ? "estoque__produto--ativo" : ""}`} onClick={async () => { try { const atualizado = await obterProduto(produto.id); setProdutos(anteriores => anteriores.map(item => item.id === atualizado.id ? atualizado : item)); setSelecionado(atualizado); setErro(""); setAba("geral"); setBuscaMov(""); setTipoMov(""); } catch (e) { setErro(e.message); } }}>
              <span className="estoque__produto-imagem">{produto.imagem ? <img src={produto.imagem} alt="" /> : <Package aria-hidden="true" />}</span><span className="estoque__produto-info"><strong>{produto.nome}</strong><span>{produto.categoria} · {produto.marca}</span><span>Quantidade: {produto.quantidade} {produto.unidade}</span></span><span className="estoque__produto-saldo"><SeloStatus texto={estado.texto} variante={estado.variante} /><strong>{moeda(produto.preco)}</strong></span>
            </button></li>;
          })}
        </ul> : <EstadoVazio texto={t.nenhumProduto} />}
        <Paginacao pagina={pagina} totalPaginas={paginas} onChange={setPagina} />
      </section>
      <aside className={`estoque__detalhe ${produtoAtual ? "estoque__detalhe--aberto" : ""}`} aria-label="Detalhes do produto">
        <div className="estoque__detalhe-topo"><Botao variante="secundario" tamanho="pequeno" onClick={() => setSelecionado(null)} className="estoque__voltar">{t.voltarLista}</Botao></div><div className="estoque__painel">
        {!produtoAtual ? <EstadoVazio icone={<Package aria-hidden="true" />} texto={t.selecionarProduto} /> : <>
          <div className="estoque__produto-resumo"><div className="estoque__produto-grande">{produtoAtual.imagem ? <img src={produtoAtual.imagem} alt={`Imagem de ${produtoAtual.nome}`} /> : <Package aria-hidden="true" />}</div><div><h2>{produtoAtual.nome}</h2><p>{produtoAtual.marca}</p><strong>{moeda(produtoAtual.preco)}</strong><p>Quantidade: {produtoAtual.quantidade} {produtoAtual.unidade}</p><SeloStatus {...estadoProduto(produtoAtual)} /></div></div>
          <Abas abas={abas} ativa={aba} onChange={setAba} />
          <div className="estoque__aba-conteudo" role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
            {aba === "geral" && <><h3>{t.detalhesProduto}</h3><dl><dt>Categoria</dt><dd>{produtoAtual.categoria}</dd><dt>Marca</dt><dd>{produtoAtual.marca}</dd><dt>Preço unitário</dt><dd>{moeda(produtoAtual.preco)}</dd><dt>Quantidade</dt><dd>{produtoAtual.quantidade} {produtoAtual.unidade}</dd><dt>Estoque mínimo</dt><dd>{produtoAtual.minimo} {produtoAtual.unidade}</dd></dl></>}
            {aba === "movimentacoes" && <div className="estoque__historico">
              <h3>Movimentações reais</h3>
              {podeCadastrar && <div className="estoque__historico-acoes"><Botao variante="secundario" tamanho="pequeno" onClick={() => abrirMovimento("entrada")}>Registrar entrada</Botao><Botao variante="secundario" tamanho="pequeno" onClick={() => abrirMovimento("ajuste")}>Ajustar quantidade</Botao></div>}
              <div className="estoque__historico-filtros"><label>Buscar<input type="search" value={buscaMov} onChange={e => setBuscaMov(e.target.value)} placeholder="Produto, usuário, motivo ou venda" /></label><label>Tipo<select value={tipoMov} onChange={e => setTipoMov(e.target.value)}><option value="">Todos</option><option value="ENTRADA">Entrada</option><option value="SAIDA">Saída por venda</option><option value="AJUSTE">Ajuste</option><option value="CADASTRO">Estoque inicial</option></select></label></div>
              {carregandoMov && <p role="status">Carregando movimentações…</p>}
              {erroMov && <p className="estoque__form-erro" role="alert">{erroMov} <Botao variante="secundario" tamanho="pequeno" onClick={() => setRecarregarMov(valor => valor + 1)}>Tentar novamente</Botao></p>}
              {!carregandoMov && !erroMov && (historicoFiltrado.length ? <ul className="estoque__movimentos">{historicoFiltrado.map(item => <li key={`${item.tipo}-${item.id}`}>
                <strong>{item.tipo === "ENTRADA" ? "Entrada" : item.tipo === "SAIDA" ? "Saída por venda" : item.tipo === "CADASTRO" ? "Estoque inicial" : "Ajuste"} · {item.quantidade > 0 ? "+" : ""}{item.quantidade} {produtoAtual.unidade}</strong>
                <span>{item.produtoNome} · {new Date(item.data).toLocaleString("pt-BR")}</span>
                <span>{item.usuarioNome || "Responsável não registrado (histórico antigo)"}</span>
                {item.motivo && <span>Motivo: {item.motivo}</span>}
                {item.saldoAnterior != null && <span>Saldo: {item.saldoAnterior} → {item.saldoPosterior}</span>}
                {item.vendaId && <Link to={rotas.comprovanteVenda(`V-${String(item.vendaId).padStart(4, "0")}`)}>Venda {item.codigoVenda || `V-${String(item.vendaId).padStart(4, "0")}`}</Link>}
              </li>)}</ul> : <EstadoVazio texto="Nenhuma movimentação encontrada para este produto." />)}
            </div>}
            {aba === "fornecedores" && (produtoAtual.fornecedor?.trim() ? <section className="estoque__fornecedor"><h3>Fornecedor do produto</h3><p>{produtoAtual.fornecedor}</p></section> : <EstadoVazio texto={t.semFornecedores} />)}
          </div>
          <div className="estoque__acoes">{podeCadastrar && <Botao variante="secundario" onClick={abrirEditarProduto}>{t.editarProduto}</Botao>}</div>
        </>}
        </div>
      </aside>
    </div>
    {modoFormulario && <DialogoVenda titulo={confirmarDescarte ? "Descartar alterações?" : modoFormulario === "editar" ? "Editar produto" : "Novo produto"} onFechar={confirmarDescarte ? () => setConfirmarDescarte(false) : fecharFormulario} classe="estoque__dialogo-novo">
      {confirmarDescarte ? <><p>As alterações não salvas serão perdidas.</p><div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setConfirmarDescarte(false)}>Continuar editando</Botao><Botao onClick={descartarFormulario}>Descartar alterações</Botao></div></> : <form className="estoque__formulario" onSubmit={salvarProduto} noValidate>
        {errosFormulario.geral && <p className="estoque__form-erro" role="alert">{errosFormulario.geral}</p>}
        <label className="estoque__imagem-campo"><span>Imagem do produto <small>(opcional, JPG, PNG ou WebP; até 5 MB)</small></span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={selecionarImagem} />{formulario.imagem ? <img src={formulario.imagem} alt="Pré-visualização do produto" /> : <span className="estoque__imagem-vazia"><ImagePlus aria-hidden="true" />Sem imagem selecionada</span>}</label>
        {errosFormulario.imagem && <p className="estoque__form-erro" role="alert">{errosFormulario.imagem}</p>}
        <div className="estoque__formulario-grade">
          <label>Nome do produto<input value={formulario.nome} onChange={e => alterarCampo("nome", e.target.value)} aria-invalid={Boolean(errosFormulario.nome)} />{errosFormulario.nome && <small>{errosFormulario.nome}</small>}</label>
          <label>Categoria<input value={formulario.categoria} maxLength="80" placeholder="Digite a categoria do produto" onChange={e => alterarCampo("categoria", e.target.value)} aria-invalid={Boolean(errosFormulario.categoria)} />{errosFormulario.categoria && <small>{errosFormulario.categoria}</small>}</label>
          <label>Marca<input value={formulario.marca} maxLength="80" placeholder="Digite a marca do produto" onChange={e => alterarCampo("marca", e.target.value)} aria-invalid={Boolean(errosFormulario.marca)} />{errosFormulario.marca && <small>{errosFormulario.marca}</small>}</label>
          <label>Fornecedor<input value={formulario.fornecedor} maxLength="100" placeholder="Digite o fornecedor do produto" onChange={e => alterarCampo("fornecedor", e.target.value)} aria-invalid={Boolean(errosFormulario.fornecedor)} />{errosFormulario.fornecedor && <small>{errosFormulario.fornecedor}</small>}</label>
          <label>Quantidade<input inputMode="numeric" value={formulario.quantidade} onChange={e => alterarCampo("quantidade", e.target.value)} aria-invalid={Boolean(errosFormulario.quantidade)} />{errosFormulario.quantidade && <small>{errosFormulario.quantidade}</small>}</label>
          {modoFormulario === "editar" && Number(formulario.quantidade) !== Number(formularioOriginal.quantidade) && <label>Motivo da alteração da quantidade<input value={formulario.motivoAjuste} maxLength="200" onChange={e => alterarCampo("motivoAjuste", e.target.value)} aria-invalid={Boolean(errosFormulario.motivoAjuste)} />{errosFormulario.motivoAjuste && <small>{errosFormulario.motivoAjuste}</small>}</label>}
          <label>Preço (R$)<input inputMode="decimal" value={formulario.preco} onChange={e => alterarCampo("preco", e.target.value.replace(",", "."))} aria-invalid={Boolean(errosFormulario.preco)} />{errosFormulario.preco && <small>{errosFormulario.preco}</small>}</label>
          <label>Estoque mínimo<input inputMode="numeric" value={formulario.minimo} onChange={e => alterarCampo("minimo", e.target.value)} aria-invalid={Boolean(errosFormulario.minimo)} />{errosFormulario.minimo && <small>{errosFormulario.minimo}</small>}</label>
        </div>
        <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={fecharFormulario} desabilitado={salvandoProduto}>Cancelar</Botao><Botao tipo="submit" carregando={salvandoProduto}>{modoFormulario === "editar" ? "Salvar alterações" : "Salvar produto"}</Botao></div>
      </form>}
    </DialogoVenda>}
    {modoMovimento && <DialogoVenda titulo={modoMovimento === "entrada" ? "Registrar entrada de estoque" : "Ajustar quantidade"} onFechar={() => { if (!salvandoMov) setModoMovimento(null); }} classe="estoque__dialogo-novo">
      <form className="estoque__formulario" onSubmit={salvarMovimento}>
        <p>{produtoAtual?.nome} · saldo atual: {produtoAtual?.quantidade} {produtoAtual?.unidade}</p>
        {erroSalvarMov && <p className="estoque__form-erro" role="alert">{erroSalvarMov}</p>}
        <label>{modoMovimento === "entrada" ? "Quantidade da entrada" : "Nova quantidade"}<input inputMode="numeric" value={formMovimento.quantidade} onChange={e => setFormMovimento(atual => ({ ...atual, quantidade: e.target.value }))} required /></label>
        {modoMovimento === "entrada" ? <><label>Preço unitário (R$)<input inputMode="decimal" value={formMovimento.precoUnitario} onChange={e => setFormMovimento(atual => ({ ...atual, precoUnitario: e.target.value.replace(",", ".") }))} required /></label><label>Fornecedor<input value={formMovimento.fornecedor} maxLength="100" onChange={e => setFormMovimento(atual => ({ ...atual, fornecedor: e.target.value }))} /></label><label>Observação<input value={formMovimento.observacao} maxLength="200" onChange={e => setFormMovimento(atual => ({ ...atual, observacao: e.target.value }))} /></label></> : <label>Motivo do ajuste<input value={formMovimento.motivo} maxLength="200" onChange={e => setFormMovimento(atual => ({ ...atual, motivo: e.target.value }))} required /></label>}
        <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setModoMovimento(null)} desabilitado={salvandoMov}>Cancelar</Botao><Botao tipo="submit" carregando={salvandoMov}>Salvar movimentação</Botao></div>
      </form>
    </DialogoVenda>}
  </section>;
}
