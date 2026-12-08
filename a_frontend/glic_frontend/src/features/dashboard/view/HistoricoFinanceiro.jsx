import Tabela from "../../../components/ui/Tabela/Tabela";
import ControleSegmentado from "../../../components/ui/ControleSegmentado/ControleSegmentado";
import { useHistoricoFinanceiroViewModel } from "../viewmodel/useHistoricoFinanceiroViewModel";

export default function HistoricoFinanceiro() {
  const { dados, tipo, setTipo, carregando, erro } = useHistoricoFinanceiroViewModel();

  return <details className="dashboard__historico">
    <summary>Histórico financeiro</summary>
    <p>Receitas e despesas de todo o histórico. Os indicadores de vendas acima seguem o período selecionado.</p>
    <ControleSegmentado rotulo="Tipo de lançamento" opcoes={[{ label: "Receitas", value: "receitas" }, { label: "Despesas", value: "despesas" }]} valor={tipo} onChange={setTipo} />
    {erro ? <p role="alert">{erro}</p> : <Tabela colunas={[{ chave: "data", titulo: "Data", render: i => new Date(i.data).toLocaleDateString("pt-BR") }, { chave: "descricao", titulo: "Descrição" }, { chave: "categoria", titulo: "Categoria", render: i => i.categoria || "Não informado" }, { chave: "valor", titulo: "Valor", render: i => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(i.valor) }]} linhas={dados[tipo]} carregando={carregando} vazio={tipo === "receitas" ? "Nenhuma receita registrada. As vendas finalizadas aparecerão aqui." : "Nenhuma despesa cadastrada."} caption={"Lançamentos de " + tipo} />}
  </details>;
}
