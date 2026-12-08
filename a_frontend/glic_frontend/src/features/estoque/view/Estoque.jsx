/*
 * TL05: quatro KPIs no topo, busca e filtros acima da lista de produtos,
 * paginação abaixo das linhas e painel de detalhes com abas ao lado.
 * Em telas menores, o painel de detalhes passa a uma gaveta/tela sobre a lista.
 */
import { AlertCircle, ImagePlus, Package, Plus, Search } from "lucide-react";
import CartaoKpi from "../../../components/ui/CartaoKpi/CartaoKpi";
import SeloStatus from "../../../components/ui/SeloStatus/SeloStatus";
import Abas from "../../../components/ui/Abas/Abas";
import Paginacao from "../../../components/ui/Paginacao/Paginacao";
import EstadoVazio from "../../../components/ui/EstadoVazio/EstadoVazio";
import Botao from "../../../components/ui/Botao/Botao";
import { textos } from "../../../constants/textos";
import DialogoVenda from "../../../components/vendas/DialogoVenda";
import "./Estoque.css";
import { moeda } from "../../../utils/formatacao";
import { useEstoqueViewModel } from "../viewmodel/useEstoqueViewModel";
export default function Estoque() {
  const { t, produtos, carregando, erro, busca, setBusca, categoria, setCategoria, marca, setMarca, status, setStatus, setSelecionado, aba, setAba, pagina, setPagina, modoFormulario, formulario, errosFormulario, salvandoProduto, confirmarDescarte, setConfirmarDescarte, sucesso, podeCadastrar, categorias, marcas, paginas, visiveis, estoqueTotal, baixos, semEstoque, produtoAtual, movimentacoes, abas, estadoProduto, descartarFormulario, fecharFormulario, abrirNovoProduto, abrirEditarProduto, alterarCampo, selecionarImagem, salvarProduto } = useEstoqueViewModel();

  return <section className="pagina-estoque" aria-labelledby="titulo-pagina">
    <div className="estoque__kpis">
      <CartaoKpi titulo={t.produtosCadastrados} valor={String(produtos.length)} carregando={carregando} />
      <CartaoKpi titulo={t.estoqueTotal} valor={moeda(estoqueTotal)} carregando={carregando} />
      <CartaoKpi titulo={t.estoqueBaixo} valor={String(baixos)} carregando={carregando} />
      <CartaoKpi titulo={t.semEstoque} valor={String(semEstoque)} carregando={carregando} />
    </div>
    {podeCadastrar && <div className="estoque__acoes-topo"><Botao variante="primario" className="estoque__novo" onClick={abrirNovoProduto}><Plus size={16} aria-hidden="true" />{t.novoProduto}</Botao></div>}
    {erro && <div className="estoque__erro" role="alert" aria-live="assertive"><AlertCircle aria-hidden="true" />{textos.comuns.erroConexao}</div>}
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
            return <li key={produto.id}><button type="button" className={`estoque__produto ${produtoAtual?.id === produto.id ? "estoque__produto--ativo" : ""}`} onClick={() => { setSelecionado(produto); setAba("geral"); }}>
              <span className="estoque__produto-imagem"><Package aria-hidden="true" /></span><span className="estoque__produto-info"><strong>{produto.nome}</strong><span>{produto.categoria} · {produto.marca}</span><span>Quantidade: {produto.quantidade} {produto.unidade}</span></span><span className="estoque__produto-saldo"><SeloStatus texto={estado.texto} variante={estado.variante} /><strong>{moeda(produto.preco)}</strong></span>
            </button></li>;
          })}
        </ul> : <EstadoVazio texto={t.nenhumProduto} />}
        <Paginacao pagina={pagina} totalPaginas={paginas} onChange={setPagina} />
      </section>
      <aside className={`estoque__detalhe ${produtoAtual ? "estoque__detalhe--aberto" : ""}`} aria-label="Detalhes do produto">
        <div className="estoque__detalhe-topo"><Botao variante="secundario" tamanho="pequeno" onClick={() => setSelecionado(null)} className="estoque__voltar">{t.voltarLista}</Botao></div><div className="estoque__painel">
        {!produtoAtual ? <EstadoVazio icone={<Package aria-hidden="true" />} texto={t.selecionarProduto} /> : <>
          <div className="estoque__produto-resumo"><div className="estoque__produto-grande"><Package aria-hidden="true" /></div><div><h2>{produtoAtual.nome}</h2><p>{produtoAtual.marca}</p><strong>{moeda(produtoAtual.preco)}</strong><p>Quantidade: {produtoAtual.quantidade} {produtoAtual.unidade}</p><SeloStatus {...estadoProduto(produtoAtual)} /></div></div>
          <Abas abas={abas} ativa={aba} onChange={setAba} />
          <div className="estoque__aba-conteudo" role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
            {aba === "geral" && <><h3>{t.detalhesProduto}</h3><dl><dt>Categoria</dt><dd>{produtoAtual.categoria}</dd><dt>Marca</dt><dd>{produtoAtual.marca}</dd><dt>Preço unitário</dt><dd>{moeda(produtoAtual.preco)}</dd><dt>Quantidade</dt><dd>{produtoAtual.quantidade} {produtoAtual.unidade}</dd><dt>Estoque mínimo</dt><dd>{produtoAtual.minimo} {produtoAtual.unidade}</dd></dl></>}
            {aba === "movimentacoes" && (movimentacoes.carregando ? <p role="status">Carregando movimentações…</p> : movimentacoes.erro ? <p role="alert">{movimentacoes.erro}</p> : movimentacoes.lista.length ? <ul>{movimentacoes.lista.map((m) => <li key={m.id}>{m.tipo}: {m.quantidade} · {new Date(m.data).toLocaleDateString("pt-BR")}</li>)}</ul> : <EstadoVazio texto={t.semMovimentacoes} />)}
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
          <label>Preço (R$)<input inputMode="decimal" value={formulario.preco} onChange={e => alterarCampo("preco", e.target.value.replace(",", "."))} aria-invalid={Boolean(errosFormulario.preco)} />{errosFormulario.preco && <small>{errosFormulario.preco}</small>}</label>
          <label>Estoque mínimo<input inputMode="numeric" value={formulario.minimo} onChange={e => alterarCampo("minimo", e.target.value)} aria-invalid={Boolean(errosFormulario.minimo)} />{errosFormulario.minimo && <small>{errosFormulario.minimo}</small>}</label>
        </div>
        <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={fecharFormulario} desabilitado={salvandoProduto}>Cancelar</Botao><Botao tipo="submit" carregando={salvandoProduto}>{modoFormulario === "editar" ? "Salvar alterações" : "Salvar produto"}</Botao></div>
      </form>}
    </DialogoVenda>}
  </section>;
}
