import { ArrowLeft, Printer } from "lucide-react";
import { Link } from "react-router-dom";
import { rotas } from "../../../constants/rotas";
import DocumentoVenda from "../../../components/vendas/DocumentoVenda";
import { ehOrcamento } from "../../../components/vendas/formatoVenda";
import "./ComprovanteVendaPage.css";
import { useComprovanteViewModel } from "../viewmodel/useComprovanteViewModel";

export default function ComprovanteVendaPage() {
  const { location, venda, carregando, erro, setTentativa, pronta } = useComprovanteViewModel();

  return <main className={"vd pagina-comprovante" + (pronta ? " pagina-comprovante--pronta" : "")}>
    <div className="pagina-comprovante__acoes" aria-label="Ações do documento">
      <Link className="vd-botao vd-botao--contorno" to={rotas.vendas} state={{ contextoVendas: location.state?.origemVendas }}><ArrowLeft size={18} aria-hidden="true" />Voltar para vendas</Link>
      {pronta && <button type="button" className="vd-botao vd-botao--primario" onClick={() => window.print()}><Printer size={18} aria-hidden="true" />{ehOrcamento(venda) ? "Imprimir orçamento" : "Imprimir comprovante"}</button>}
    </div>
    {carregando && <p className="pagina-comprovante__estado" role="status">Carregando documento…</p>}
    {!carregando && erro && <div className="pagina-comprovante__erro">
      <p className="vd-aviso vd-aviso--erro" role="alert">{erro}</p>
      <button type="button" className="vd-botao vd-botao--contorno" onClick={() => setTentativa(valor => valor + 1)}>Tentar novamente</button>
    </div>}
    {pronta && <div className="pagina-comprovante__folha"><DocumentoVenda venda={venda} /></div>}
  </main>;
}
