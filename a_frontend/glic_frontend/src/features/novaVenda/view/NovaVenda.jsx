import { Link } from "react-router-dom";
import { Check, FileText } from "lucide-react";
import { rotas } from "../../../constants/rotas";
import { ModalDocumento } from "../../../components/vendas/DocumentoVenda";
import "../../../components/vendas/VendasUi.css";
import EtapaItens from "./EtapaItens";
import EtapaPagamento from "./EtapaPagamento";
import EtapaConclusao from "./EtapaConclusao";
import { useNovaVendaViewModel } from "../viewmodel/useNovaVendaViewModel";
import "./NovaVenda.css";

const etapas = [
  { numero: 1, rotulo: "Itens e serviços" },
  { numero: 2, rotulo: "Pagamento" },
  { numero: 3, rotulo: "Conclusão" }
];
const cabecalhos = {
  1: { titulo: "Nova venda", subtitulo: "Monte o pedido e organize a instalação em um só lugar." },
  2: { titulo: "Pagamento", subtitulo: "Confira os valores e, se o cliente já pagou, confirme o recebimento." },
  3: { titulo: "Venda concluída", subtitulo: "Consulte o comprovante ou acompanhe todas as vendas." }
};

export default function NovaVenda() {
  const {
    usuario, estado, atualizar, produtos, setProdutos, numero, carregando, erroCarga, aviso, setAviso,
    previa, setPrevia, tentarNovamente, totais, vendaPrevia, novaVenda, etapa, numeroExibido
  } = useNovaVendaViewModel();
  const cabecalho = cabecalhos[etapa];

  return <section className="vd nova-venda" aria-labelledby="nova-venda-titulo">
    <header className="nv-topo">
      <div className="nv-topo__texto">
        <h2 id="nova-venda-titulo">{cabecalho.titulo}</h2>
        <p>{cabecalho.subtitulo}</p>
      </div>
      <div className="nv-topo__acoes">
        {etapa === 1 && <>
          <Link className="vd-botao vd-botao--contorno" to={rotas.vendas}>Voltar para vendas</Link>
          <button type="button" className="vd-botao vd-botao--escuro" disabled={!estado.itens.length || carregando} title={!estado.itens.length ? "Adicione itens para ver o orçamento" : undefined} onClick={() => setPrevia(true)}><FileText size={18} aria-hidden="true" />Ver orçamento</button>
        </>}
        {etapa === 2 && <button type="button" className="vd-botao vd-botao--contorno" onClick={() => atualizar({ etapa: 1 })}>Voltar para a venda</button>}
      </div>
      <div className="nv-etapas">
        <ol aria-label="Etapas da venda">
          {etapas.map(item => {
            const situacao = item.numero < etapa ? "feita" : item.numero === etapa ? "atual" : "proxima";
            return <li key={item.numero} className={"nv-etapa nv-etapa--" + situacao} aria-current={situacao === "atual" ? "step" : undefined}>
              <span className="nv-etapa__numero">{situacao === "feita" ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : item.numero}</span>
              <span className="nv-etapa__rotulo">{item.rotulo}<span className="vd-sr">{situacao === "feita" ? " (concluída)" : situacao === "atual" ? " (etapa atual)" : ""}</span></span>
            </li>;
          })}
        </ol>
        <span className="nv-etapas__numero" title={estado.concluida ? undefined : "Número previsto do pedido"}>{numeroExibido ? "Venda " + numeroExibido : "Nova venda"}</span>
      </div>
    </header>

    {erroCarga && <div className="vd-aviso vd-aviso--erro nv-aviso" role="alert"><span>{erroCarga}</span><button type="button" className="vd-botao vd-botao--contorno vd-botao--pequeno" onClick={tentarNovamente}>Tentar novamente</button></div>}
    {aviso && etapa !== 3 && <p className="vd-aviso vd-aviso--info nv-aviso" role="status">{aviso}</p>}

    {etapa === 1 && <EtapaItens estado={estado} atualizar={atualizar} produtos={produtos} carregando={carregando} usuario={usuario} numero={numero} totais={totais} onAviso={setAviso} />}
    {etapa === 2 && <EtapaPagamento estado={estado} atualizar={atualizar} usuario={usuario} numero={numero} totais={totais} onProdutos={setProdutos} />}
    {etapa === 3 && <EtapaConclusao venda={estado.concluida} onNovaVenda={novaVenda} />}

    {etapa !== 3 && <footer className="nv-rodape">
      <span>Preços de produtos conforme o estoque · Serviços com valor informado pelo vendedor</span>
      <span>{estado.orcamentoId ? "Orçamento " + estado.orcamentoNumero + " em edição" : "Venda em andamento"}</span>
    </footer>}

    {previa && <ModalDocumento venda={vendaPrevia} onFechar={() => setPrevia(false)} rotuloFechar="Voltar para a venda" semImprimir />}
  </section>;
}
