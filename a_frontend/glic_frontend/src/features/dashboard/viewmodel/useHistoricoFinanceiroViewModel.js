import { useEffect, useState } from "react";
import { listarReceitas, listarDespesas } from "../model/financeiroModel";

/** ViewModel da tela HistoricoFinanceiro: estado, regras e chamadas ao Model. A View só exibe. */
export function useHistoricoFinanceiroViewModel() {
  const [dados, setDados] = useState({ receitas: [], despesas: [] });
  const [tipo, setTipo] = useState("receitas");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let ativo = true;
    Promise.all([listarReceitas(), listarDespesas()]).then(([receitas, despesas]) => { if (ativo) setDados({ receitas, despesas }); })
      .catch(() => { if (ativo) setErro("Não foi possível carregar os lançamentos."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  return { dados, tipo, setTipo, carregando, erro };
}
