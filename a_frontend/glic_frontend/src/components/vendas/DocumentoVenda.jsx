import { Link } from "react-router-dom";
import { Printer, X } from "lucide-react";
import ModalVenda from "./ModalVenda";
import "./VendasUi.css";
import { rotas } from "../../constants/rotas";
import { dataCurta, ehOrcamento, formaCurta, moeda, nomeCliente, pagamentoDaVenda, textoVeiculo } from "./formatoVenda";
import "./DocumentoVenda.css";

export function documentoValido(venda) {
  return Boolean(venda?.id && Array.isArray(venda.itens) && venda.itens.length && Number.isFinite(Number(venda.total)) && !Number.isNaN(new Date(venda.data).getTime()));
}

/** Comprovante (venda finalizada) ou orçamento (aguardando aprovação), no layout do Figma. */
export default function DocumentoVenda({ venda, onFechar, rotuloId = "documento-venda-titulo" }) {
  const orcamento = ehOrcamento(venda);
  const cliente = nomeCliente(venda);
  const veiculo = textoVeiculo(venda.veiculo);
  const telefone = typeof venda.cliente === "object" ? venda.cliente?.telefone : "";
  const pagamento = typeof venda.pagamento === "object" && venda.pagamento ? venda.pagamento : null;
  const desconto = Number(venda.desconto) || 0;
  const subtotal = Number.isFinite(Number(venda.subtotal)) ? Number(venda.subtotal) : Number(venda.total) + desconto;

  return <article className="documento-venda" aria-labelledby={rotuloId}>
    <header className="documento-venda__marca">
      <div>
        <p className="documento-venda__loja">OFICINA D SOM</p>
        <p className="documento-venda__ramo">Acessórios e serviços automotivos</p>
      </div>
      {onFechar && <button type="button" className="vd-icone-botao documento-venda__fechar" aria-label={orcamento ? "Fechar orçamento" : "Fechar comprovante"} onClick={onFechar}><X size={20} aria-hidden="true" /></button>}
    </header>

    <div className="documento-venda__titulo">
      <div>
        <h2 id={rotuloId}>{orcamento ? "Orçamento da venda" : "Comprovante de venda"}</h2>
        <p>{orcamento ? "Orçamento " : "Pedido "}{venda.numero || venda.id} · {dataCurta(venda.data)}</p>
      </div>
      <span className={"vd-selo " + (orcamento ? "vd-selo--alerta" : "vd-selo--sucesso")}>{orcamento ? "Aguardando aprovação" : "Pagamento confirmado"}</span>
    </div>

    <dl className="documento-venda__pessoas">
      <div>
        <dt>Cliente</dt>
        <dd><strong>{cliente || "Não informado"}</strong>{veiculo && <span>{veiculo}</span>}{telefone && <span>{telefone}</span>}</dd>
      </div>
      <div>
        <dt>Vendedor</dt>
        <dd><strong>{venda.usuarioNome || "Não informado"}</strong></dd>
      </div>
    </dl>

    <table className="documento-venda__tabela">
      <caption className="vd-sr">Itens {orcamento ? "do orçamento" : "da venda"}</caption>
      <thead><tr><th scope="col">Descrição</th><th scope="col">Qtd.</th><th scope="col">Valor</th></tr></thead>
      <tbody>{venda.itens.map((item, indice) => <tr key={item.id || indice}>
        <td><strong>{item.nome}</strong>{(item.detalhe || item.tipo === "servico") && <small>{[item.tipo === "servico" ? "Serviço" : "", item.detalhe].filter(Boolean).join(" · ")}</small>}</td>
        <td>{item.quantidade}</td>
        <td>{moeda(item.total ?? item.preco * item.quantidade)}</td>
      </tr>)}</tbody>
    </table>

    <dl className="documento-venda__totais">
      <div><dt>Subtotal</dt><dd>{moeda(subtotal)}</dd></div>
      {desconto > 0 && <div><dt>Desconto</dt><dd className="vd-desconto">− {moeda(desconto)}</dd></div>}
      <div className="documento-venda__total"><dt>{orcamento ? "Total do orçamento" : "Total pago · " + formaCurta(venda)}</dt><dd>{moeda(venda.total)}</dd></div>
    </dl>
    {!orcamento && <p className="documento-venda__pagamento">{pagamentoDaVenda(venda)}{pagamento?.comJuros && " · total no cartão " + moeda(pagamento.totalCobrado)}</p>}
    {venda.observacao && <p className="documento-venda__observacao"><strong>Observação:</strong> {venda.observacao}</p>}

    <footer className="documento-venda__rodape">
      <p>{orcamento ? "Orçamento não fiscal · Valores sujeitos a alteração" : "Comprovante não fiscal · Não substitui a nota fiscal"}</p>
      {venda.origem === "local" && <p>Registro salvo somente neste navegador.</p>}
    </footer>
  </article>;
}

/** Modal com o documento e as ações (imprimir / fechar). */
export function ModalDocumento({ venda, onFechar, rotuloFechar, estadoImpressao, semImprimir = false }) {
  const orcamento = ehOrcamento(venda);
  return <ModalVenda rotuloId="documento-venda-modal" largura={600} onFechar={onFechar}>
    <div className="documento-venda__modal">
      <DocumentoVenda venda={venda} onFechar={onFechar} rotuloId="documento-venda-modal" />
      <div className="documento-venda__acoes">
        {!semImprimir && <Link className="vd-botao vd-botao--contorno" to={rotas.comprovanteVenda(venda.id)} state={estadoImpressao}><Printer size={18} aria-hidden="true" />Imprimir</Link>}
        <button type="button" className="vd-botao vd-botao--escuro" data-autofoco onClick={onFechar}>{rotuloFechar || (orcamento ? "Fechar orçamento" : "Fechar comprovante")}</button>
      </div>
    </div>
  </ModalVenda>;
}
