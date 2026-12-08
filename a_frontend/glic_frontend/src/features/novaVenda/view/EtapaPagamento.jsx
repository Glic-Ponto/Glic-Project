import { Banknote, Car, Check, CreditCard, Info, QrCode, User, Wallet, Wrench } from "lucide-react";
import { formasPagamento } from "../../../constants/vendas";
import { moeda } from "../../vendas/model/parcelamento";
import { centavos } from "./utilitarios";
import { useEtapaPagamentoViewModel } from "../viewmodel/useEtapaPagamentoViewModel";

const icones = { PIX: QrCode, CREDITO: CreditCard, DEBITO: Wallet, DINHEIRO: Banknote };

export default function EtapaPagamento({ estado, atualizar, usuario, numero, totais, onProdutos }) {
  const { enviando, erro, pagamento, itens, cliente, veiculo, total, opcoes, parcela, confirmado, servicos, instalacoes, texto, quantidade, pode, mudar, linhaPagamento, confirmar } = useEtapaPagamentoViewModel({ estado, atualizar, usuario, numero, totais, onProdutos });

  return <div className="nv-grade">
    <div className="nv-coluna">
      <section className="vd-cartao nv-faixa" aria-label="Cliente e veículo">
        <div><span className="nv-cliente__rotulo"><User size={16} aria-hidden="true" />Cliente</span><strong>{cliente.nome || "Não informado"}</strong></div>
        <div><span className="nv-cliente__rotulo"><Car size={16} aria-hidden="true" />Veículo</span><strong>{[veiculo.modelo, veiculo.tipo, veiculo.placa].filter(Boolean).join(" · ") || "Não informado"}</strong></div>
        <span className={"vd-selo " + (confirmado ? "vd-selo--sucesso" : "vd-selo--alerta")}>{confirmado ? "Pagamento recebido" : "Aguardando pagamento"}</span>
      </section>

      <section className="vd-cartao nv-secao" aria-labelledby="nv-forma-titulo">
        <div className="nv-secao__topo nv-secao__topo--coluna">
          <h3 id="nv-forma-titulo">Forma de pagamento</h3>
          <p>Selecione como o cliente vai pagar.</p>
        </div>
        <div className="nv-formas" role="radiogroup" aria-labelledby="nv-forma-titulo">
          {formasPagamento.map(forma => {
            const Icone = icones[forma.valor];
            const ativo = pagamento.forma === forma.valor;
            return <label key={forma.valor} className={"nv-forma" + (ativo ? " nv-forma--ativa" : "")}>
              <input type="radio" name="nv-forma" className="vd-sr" value={forma.valor} checked={ativo} disabled={enviando} onChange={() => mudar({ forma: forma.valor, confirmado: false, parcelas: forma.valor === "CREDITO" ? pagamento.parcelas || 1 : 1 })} />
              <Icone size={22} aria-hidden="true" />
              <strong>{forma.rotulo}</strong>
              <small>{forma.descricao}</small>
            </label>;
          })}
        </div>

        <div className="nv-detalhe-pagamento">
          <div>
            <h4>{texto.titulo}</h4>
            <p>{texto.descricao}</p>
          </div>
          <p className="vd-aviso vd-aviso--info"><Info size={18} aria-hidden="true" />{texto.info}</p>

          {pagamento.forma === "CREDITO" && <fieldset className="nv-parcelas" disabled={enviando}>
            <legend>Parcelas</legend>
            <div className="nv-parcelas__grade">
              {opcoes.map(opcao => <label key={opcao.quantidade} className={"nv-parcela" + (opcao.quantidade === pagamento.parcelas ? " nv-parcela--ativa" : "")}>
                <input type="radio" name="nv-parcela" className="vd-sr" checked={opcao.quantidade === pagamento.parcelas} onChange={() => mudar({ parcelas: opcao.quantidade, confirmado: false })} />
                <strong>{opcao.quantidade}x {moeda(opcao.parcela)}</strong>
                <small className={opcao.comJuros ? "" : "nv-parcela__sem-juros"}>{opcao.comJuros ? "Total " + moeda(opcao.totalPago) : "Sem juros"}</small>
              </label>)}
            </div>
            {parcela?.comJuros && <p className="nv-parcelas__nota">No cartão: {moeda(parcela.totalPago)} ({moeda(parcela.totalPago - total)} de juros pagos pelo cliente). A loja recebe {moeda(total)}.</p>}
            {!parcela?.comJuros && parcela?.quantidade > 1 && parcela.ultima !== parcela.parcela && <p className="nv-parcelas__nota">A última parcela fica em {moeda(parcela.ultima)} para ajustar os centavos.</p>}
          </fieldset>}

          <div className="vd-campo nv-valor-fixo">
            <span>{pagamento.forma === "CREDITO" ? "Valor cobrado no cartão" : "Valor a receber"}</span>
            <span className="vd-entrada-moeda nv-valor-fixo__caixa"><span>R$</span><output>{(parcela ? parcela.totalPago : total).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</output></span>
          </div>

          <label className="nv-confirmacao">
            <input type="checkbox" checked={pagamento.confirmado} disabled={enviando} onChange={e => mudar({ confirmado: e.target.checked })} />
            <span>{texto.confirmar}</span>
          </label>
        </div>
      </section>

      {servicos.length > 0 && <section className="vd-cartao nv-instalacao" aria-labelledby="nv-instalacao-titulo">
        <span className="nv-instalacao__icone"><Wrench size={20} aria-hidden="true" /></span>
        <div>
          <h3 id="nv-instalacao-titulo">Instalação a combinar</h3>
          <p>{(instalacoes.length ? instalacoes : servicos).map(i => [i.nome, i.detalhe].filter(Boolean).join(" · ")).join(" | ")}</p>
          <small>O agendamento poderá ser realizado após a confirmação da venda.</small>
        </div>
      </section>}
    </div>

    <aside className="vd-cartao nv-resumo" aria-labelledby="nv-resumo-pagamento">
      <div className="nv-resumo__topo">
        <div>
          <h3 id="nv-resumo-pagamento">Resumo do pagamento</h3>
          <p>{(estado.orcamentoId ? "Orçamento " + estado.orcamentoNumero : "Pedido " + (numero || "novo")) + " · " + quantidade + (quantidade === 1 ? " item" : " itens")}</p>
        </div>
      </div>
      <ul className="nv-itens nv-itens--simples">
        {itens.map(item => <li key={item.id}>
          <span>{item.quantidade} × {item.nome}{item.tipo === "servico" && <small>Serviço</small>}</span>
          <strong>{moeda((centavos(item.preco) * item.quantidade) / 100)}</strong>
        </li>)}
      </ul>
      <dl className="nv-totais">
        <div><dt>Subtotal</dt><dd>{moeda(totais.subtotal)}</dd></div>
        {totais.desconto > 0 && <div><dt>Desconto</dt><dd className="vd-desconto">− {moeda(totais.desconto)}</dd></div>}
        <div className="nv-totais__total"><dt>Total a receber</dt><dd>{moeda(total)}</dd></div>
      </dl>
      <p className="nv-resumo__forma">{linhaPagamento}</p>
      {erro && <p className="vd-aviso vd-aviso--erro" role="alert">{erro}</p>}
      <div className="nv-resumo__acoes">
        <button type="button" className="vd-botao vd-botao--primario vd-botao--bloco" disabled={!pode} aria-describedby="nv-confirmar-ajuda" onClick={confirmar}>
          <Check size={18} aria-hidden="true" />{enviando ? "Registrando…" : "Finalizar venda"}
        </button>
        <p className="nv-resumo__pendencia" id="nv-confirmar-ajuda">{confirmado ? "A venda será registrada com o pagamento realizado." : "Sem a confirmação do recebimento, a venda será registrada como “Aguardando pagamento”."}</p>
      </div>
    </aside>
  </div>;
}
