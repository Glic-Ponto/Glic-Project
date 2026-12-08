import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { rotas } from "../../constants/rotas";
import { obterVenda } from "../../services/vendasService";
import DocumentoVenda, { documentoValido } from "../../components/vendas/DocumentoVenda";
import { ehDocumentoOrcamento } from "../../components/vendas/formatoVenda";
import "./ComprovanteVendaPage.css";

export default function ComprovanteVendaPage() {
  const { id } = useParams();
  const location = useLocation();
  const [venda, setVenda] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const pronta = Boolean(venda);

  useEffect(() => {
    let ativo = true;
    setVenda(null);
    setErro("");
    setCarregando(true);
    obterVenda(id).then(resultado => {
      if (!ativo) return;
      if (resultado.status === "rascunho") {
        setErro("Rascunhos não geram documento.");
        return;
      }
      if (!documentoValido(resultado)) {
        setErro("Os dados desta venda estão incompletos. O documento não pode ser impresso com segurança.");
        return;
      }
      setVenda(resultado);
    }).catch(falha => {
      if (!ativo) return;
      setErro(falha.codigo === "VENDA_NAO_ENCONTRADA"
        ? "Venda não encontrada no banco de dados."
        : "Não foi possível conectar ao servidor para carregar a venda. Tente novamente.");
    }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [id, tentativa]);

  return <main className={"vd pagina-comprovante" + (pronta ? " pagina-comprovante--pronta" : "")}>
    <div className="pagina-comprovante__acoes" aria-label="Ações do documento">
      <Link className="vd-botao vd-botao--contorno" to={rotas.vendas} state={{ contextoVendas: location.state?.origemVendas }}><ArrowLeft size={18} aria-hidden="true" />Voltar para vendas</Link>
      {pronta && <button type="button" className="vd-botao vd-botao--primario" onClick={() => window.print()}><Printer size={18} aria-hidden="true" />{ehDocumentoOrcamento(venda) ? "Imprimir orçamento" : "Imprimir comprovante"}</button>}
    </div>
    {carregando && <p className="pagina-comprovante__estado" role="status">Carregando documento…</p>}
    {!carregando && erro && <div className="pagina-comprovante__erro">
      <p className="vd-aviso vd-aviso--erro" role="alert">{erro}</p>
      <button type="button" className="vd-botao vd-botao--contorno" onClick={() => setTentativa(valor => valor + 1)}>Tentar novamente</button>
    </div>}
    {pronta && <div className="pagina-comprovante__folha"><DocumentoVenda venda={venda} /></div>}
  </main>;
}
