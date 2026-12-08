import { Bell } from "lucide-react";
import { moeda } from "../../../utils/formatacao";
import { useNotificacoesViewModel } from "./useNotificacoesViewModel";
import "./Notificacoes.css";

const LIMITE = 5;

export default function Notificacoes() {
  const { ref, pendentes, aberto, alternar, abrirVendas } = useNotificacoesViewModel();
  const total = pendentes.length;
  const rotulo = total ? `Notificações: ${total} ${total === 1 ? "venda aguardando" : "vendas aguardando"} pagamento` : "Notificações";

  return (
    <div className="notificacoes" ref={ref}>
      <button className="notificacoes__gatilho" type="button" aria-label={rotulo} aria-expanded={aberto} aria-haspopup="true" onClick={alternar}>
        <Bell aria-hidden="true" />
        {total > 0 && <span className="notificacoes__ponto" aria-hidden="true" />}
      </button>
      {aberto && <div className="notificacoes__painel" role="region" aria-label="Notificações">
        <p className="notificacoes__titulo">Notificações</p>
        {total === 0 ? <p className="notificacoes__vazio">Nenhuma notificação no momento.</p> : <>
          <ul className="notificacoes__lista">
            {pendentes.slice(0, LIMITE).map(venda => (
              <li key={venda.id}>
                <button type="button" onClick={() => abrirVendas(venda)}>
                  <strong>Pedido {venda.numero} aguardando pagamento</strong>
                  <span>{[venda.cliente?.nome, moeda(venda.total)].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
          <button className="notificacoes__todas" type="button" onClick={() => abrirVendas(null)}>{total > LIMITE ? `Ver todas (${total})` : "Ver em Vendas"}</button>
        </>}
      </div>}
    </div>
  );
}
