import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { obterVenda } from "../model/vendasModel";
import { documentoValido } from "../../../components/vendas/DocumentoVenda";

/** ViewModel da tela ComprovanteVendaPage: estado, regras e chamadas ao Model. A View só exibe. */
export function useComprovanteViewModel() {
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
      if (!documentoValido(resultado)) {
        setErro("Os dados desta venda estão incompletos. O documento não pode ser impresso com segurança.");
        return;
      }
      setVenda(resultado);
    }).catch(falha => {
      if (!ativo) return;
      setErro(falha.codigo === "VENDA_NAO_ENCONTRADA" ? "Venda não encontrada." : falha.message);
    }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [id, tentativa]);

  return { location, venda, carregando, erro, setTentativa, pronta };
}
