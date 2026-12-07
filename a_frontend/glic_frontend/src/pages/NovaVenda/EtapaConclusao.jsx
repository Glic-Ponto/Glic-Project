import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Check, FileText, List, Plus } from "lucide-react";
import { rotas } from "../../constants/rotas";
import { ModalDocumento } from "../../components/vendas/DocumentoVenda";
import { dataHora, formaCurta, moeda, nomeCliente, temServicos, textoVeiculo } from "../../components/vendas/formatoVenda";

export default function EtapaConclusao({ venda, onNovaVenda }) {
  const [comprovante, setComprovante] = useState(false);
  const pagamento = typeof venda.pagamento === "object" ? venda.pagamento : null;
  const cliente = nomeCliente(venda);
  const veiculo = textoVeiculo(venda.veiculo);
  const pago = pagamento?.confirmado !== false;

  return <div className="nv-conclusao">
    <section className="vd-cartao nv-conclusao__cartao" aria-labelledby="nv-conclusao-titulo">
      <span className="nv-conclusao__check"><Check size={28} strokeWidth={3} aria-hidden="true" /></span>
      <p className={"nv-conclusao__selo" + (pago ? "" : " nv-conclusao__selo--pendente")}>{pago ? "Pagamento realizado" : "Aguardando pagamento"}</p>
      <h3 id="nv-conclusao-titulo">Venda concluída!</h3>
      <p className="nv-conclusao__sub" role="status">{pago ? "O recebimento foi registrado." : "A venda foi registrada e o pagamento está pendente."}</p>

      <div className="nv-conclusao__dados">
        <div>
          <span className="nv-conclusao__rotulo">Pedido {venda.numero}</span>
          <strong>{dataHora(venda.data)}</strong>
          <span>Vendedor: {venda.usuarioNome || "—"}</span>
        </div>
        <div>
          <span className="nv-conclusao__rotulo">Cliente e veículo</span>
          <strong>{cliente || "Cliente não informado"}</strong>
          <span>{veiculo || "Veículo não informado"}</span>
        </div>
      </div>

      <div className="nv-conclusao__itens">
        <h4>Itens da venda</h4>
        <ul>{venda.itens.map(item => <li key={item.id}><span>{item.quantidade} × {item.nome}</span><span>{moeda(item.total)}</span></li>)}</ul>
      </div>

      <div className="nv-conclusao__total">
        <span>{pago ? "Total recebido via " : "Total a receber via "}{formaCurta(venda)}</span>
        <strong>{moeda(venda.total)}</strong>
        {venda.desconto > 0 && <small className="vd-desconto">Desconto de {moeda(venda.desconto)} aplicado</small>}
        {pagamento?.forma === "CREDITO" && <small>{pagamento.parcelas}x de {moeda(pagamento.valorParcela)}{pagamento.comJuros ? " · total no cartão " + moeda(pagamento.totalCobrado) : " sem juros"}</small>}
      </div>

      {venda.origem === "local" && <p className="vd-aviso vd-aviso--alerta">Venda somente de serviços: fica registrada neste navegador, pois serviços não são enviados ao servidor.</p>}
      {venda.complementoSalvo === false && <p className="vd-aviso vd-aviso--alerta">A venda foi registrada, mas cliente, veículo e serviços não puderam ser salvos neste navegador.</p>}

      <div className="nv-conclusao__acoes">
        <button type="button" className="vd-botao vd-botao--primario vd-botao--bloco" onClick={() => setComprovante(true)}><FileText size={18} aria-hidden="true" />Visualizar comprovante</button>
        <Link className="vd-botao vd-botao--escuro vd-botao--bloco" to={rotas.vendas}><List size={18} aria-hidden="true" />Visualizar vendas</Link>
        <button type="button" className="vd-botao vd-botao--texto" onClick={onNovaVenda}><Plus size={16} aria-hidden="true" />Iniciar nova venda</button>
      </div>

      {temServicos(venda) && <p className="nv-conclusao__instalacao"><CalendarClock size={16} aria-hidden="true" />Instalação a combinar com o cliente.</p>}
    </section>
    {comprovante && <ModalDocumento venda={venda} onFechar={() => setComprovante(false)} />}
  </div>;
}
