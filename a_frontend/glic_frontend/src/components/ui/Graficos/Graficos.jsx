import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useEffect, useState } from "react";
import Cartao from "../Cartao/Cartao";
import "./Graficos.css";

export default function Graficos({ titulo, descricao, dados = [], tipo = "linha", chaveX = "nome", chaveY = "valor", formatarValor = (v) => v, formatarRotulo = (v) => v, interativo = false }) {
  const [indiceSelecionado, setIndiceSelecionado] = useState(null);
  const [movimentoReduzido, setMovimentoReduzido] = useState(false);
  useEffect(() => setIndiceSelecionado(null), [dados]);
  useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    const atualizar = () => setMovimentoReduzido(consulta.matches);
    atualizar();
    consulta.addEventListener("change", atualizar);
    return () => consulta.removeEventListener("change", atualizar);
  }, []);
  const tick = { fill: "var(--cor-texto-secundario)", fontSize: 12 };
  const pontoLinha = ({ cx, cy, index, payload }) => <circle
    cx={cx} cy={cy} r={indiceSelecionado === index ? 6 : 4}
    fill={indiceSelecionado === index ? "var(--cor-dados-1)" : "var(--cor-superficie)"}
    stroke="var(--cor-dados-1)" strokeWidth={2}
    role={interativo ? "button" : undefined}
    tabIndex={interativo ? 0 : -1}
    aria-label={interativo ? `${formatarRotulo(payload[chaveX])}: ${formatarValor(payload[chaveY])}` : undefined}
    onClick={interativo ? () => setIndiceSelecionado(index) : undefined}
    onKeyDown={interativo ? evento => { if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); setIndiceSelecionado(index); } } : undefined}
    className={interativo ? "ui-graficos__ponto" : undefined}
  />;
  const barra = props => {
    const { x, y, width, height, index, payload } = props;
    const selecionada = indiceSelecionado === index;
    return <rect x={x} y={y} width={width} height={height} rx={3}
      fill={selecionada ? "var(--cor-dados-2)" : "var(--cor-informacao)"}
      role={interativo ? "button" : undefined} tabIndex={interativo ? 0 : -1}
      aria-label={interativo ? `${formatarRotulo(payload[chaveX])}: ${formatarValor(payload[chaveY])}` : undefined}
      onClick={interativo ? () => setIndiceSelecionado(index) : undefined}
      onKeyDown={interativo ? evento => { if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); setIndiceSelecionado(index); } } : undefined}
      className={interativo ? "ui-graficos__barra" : undefined}
    />;
  };
  const dadoSelecionado = indiceSelecionado == null ? null : dados[indiceSelecionado];
  return <Cartao titulo={titulo} className={`ui-graficos${interativo ? " ui-graficos--interativo" : ""}`}>
    <p className="ui-graficos__descricao">{descricao}</p>
    <div className="ui-graficos__area">
      <ResponsiveContainer width="100%" height="100%">
        {tipo === "barra" ?
          <BarChart data={dados} layout="vertical" margin={{ top: 4, right: 76, bottom: 4, left: 0 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey={chaveX} tick={tick} width={92} tickLine={false} axisLine={false} />
            <Tooltip formatter={(valor) => formatarValor(valor)} labelFormatter={formatarRotulo} />
            <Bar dataKey={chaveY} fill="var(--cor-informacao)" barSize={18} shape={interativo ? barra : undefined} isAnimationActive={!movimentoReduzido} animationDuration={560} animationEasing="ease-out">
              <LabelList dataKey={chaveY} position="right" formatter={formatarValor} style={tick} />
            </Bar>
          </BarChart> :
          <LineChart data={dados} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--cor-borda)" vertical={false} />
            <XAxis dataKey={chaveX} tick={tick} tickLine={false} minTickGap={16} />
            <YAxis tick={tick} tickLine={false} axisLine={false} width={44} />
            <Tooltip formatter={(valor) => formatarValor(valor)} labelFormatter={formatarRotulo} />
            <Line dataKey={chaveY} stroke="var(--cor-dados-1)" strokeWidth={2.5} dot={interativo ? pontoLinha : false} activeDot={{ fill: "var(--cor-dados-1)", r: 5 }} isAnimationActive={!movimentoReduzido} animationDuration={620} animationEasing="ease-out" />
          </LineChart>}
      </ResponsiveContainer>
    </div>
    {interativo && <div className="ui-graficos__selecao" aria-live="polite" aria-atomic="true">
      {dadoSelecionado ? <><span>{formatarRotulo(dadoSelecionado[chaveX], [{ payload: dadoSelecionado }])}</span><strong>{formatarValor(dadoSelecionado[chaveY])}</strong></> : <span>Selecione um ponto ou barra para consultar o valor.</span>}
    </div>}
    <details className="ui-graficos__dados">
      <summary>Consultar dados em tabela</summary>
      <table>
        <caption>{titulo}: dados equivalentes ao gráfico</caption>
        <thead><tr><th scope="col">{chaveX}</th><th scope="col">{chaveY}</th></tr></thead>
        <tbody>{dados.map((item, i) => <tr key={`${item[chaveX]}-${i}`}><td>{item[chaveX]}</td><td>{formatarValor(item[chaveY])}</td></tr>)}</tbody>
      </table>
    </details>
  </Cartao>;
}
