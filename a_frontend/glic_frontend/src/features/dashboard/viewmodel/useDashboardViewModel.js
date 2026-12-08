import { useEffect, useState } from "react";
import { obterResumoDashboard } from "../model/dashboardModel";
import { textos } from "../../../constants/textos";
import { useAuth } from "../../../contexts/AuthContext";
import { moeda } from "../../../utils/formatacao";

/** ViewModel da tela Dashboard: estado, regras e chamadas ao Model. A View só exibe. */
export function useDashboardViewModel() {
  const { usuario } = useAuth();
  const t = textos.dashboard;
  const [periodo, setPeriodo] = useState("hoje");
  const [periodoPersonalizado, setPeriodoPersonalizado] = useState(null);
  const [rascunhoPersonalizado, setRascunhoPersonalizado] = useState({ inicio: "", fim: "" });
  const [modalPeriodo, setModalPeriodo] = useState(false);
  const [erroPeriodo, setErroPeriodo] = useState("");
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    if (periodo === "personalizado" && !periodoPersonalizado) return;
    obterResumoDashboard(periodo, periodoPersonalizado).then((dados) => {
      if (ativo) { setResumo(dados); setErro(false); }
    }).catch(() => { if (ativo) setErro(true); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [periodo, periodoPersonalizado]);

  function alterarPeriodo(valor) {
    if (valor === "personalizado") { setRascunhoPersonalizado(periodoPersonalizado || { inicio: "", fim: "" }); setErroPeriodo(""); setModalPeriodo(true); return; }
    setPeriodo(valor);
  }
  function aplicarPeriodo() {
    if (!rascunhoPersonalizado.inicio || !rascunhoPersonalizado.fim) { setErroPeriodo("Selecione a data inicial e a data final."); return; }
    if (rascunhoPersonalizado.fim < rascunhoPersonalizado.inicio) { setErroPeriodo("A data final não pode ser anterior à data inicial."); return; }
    setPeriodoPersonalizado(rascunhoPersonalizado); setPeriodo("personalizado"); setModalPeriodo(false);
  }

  const kpis = [
    { titulo: t.faturamento, valor: moeda(resumo?.faturamento) },
    { titulo: t.vendasRealizadas, valor: String(resumo?.vendas ?? 0) },
    { titulo: t.ticketMedio, valor: moeda(resumo?.ticketMedio) },
    { titulo: t.descontos, valor: moeda(resumo?.descontos) }
  ];

  return { usuario, t, periodo, rascunhoPersonalizado, setRascunhoPersonalizado, modalPeriodo, setModalPeriodo, erroPeriodo, setErroPeriodo, resumo, carregando, erro, alterarPeriodo, aplicarPeriodo, kpis };
}
