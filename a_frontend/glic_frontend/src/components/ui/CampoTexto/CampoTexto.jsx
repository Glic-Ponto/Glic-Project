import { forwardRef } from "react";
import { AlertCircle } from "lucide-react";
import "./CampoTexto.css";

/** `icone` (componente lucide) e `acao` (elemento à direita) são opcionais; sem eles o campo fica como antes. */
const CampoTexto = forwardRef(function CampoTexto({ id, label, tipo = "text", valor, onChange, placeholder, ajuda, erro, desabilitado = false, carregando = false, autoComplete, required = false, icone: Icone, acao, ...props }, ref) {
  const erroId = `${id}-erro`;
  const ajudaId = `${id}-ajuda`;
  const input = <input {...props} ref={ref} id={id} type={tipo} value={valor ?? ""} onChange={onChange} placeholder={placeholder} disabled={desabilitado || carregando} autoComplete={autoComplete} required={required} aria-invalid={Boolean(erro)} aria-describedby={[erro ? erroId : "", ajuda ? ajudaId : ""].filter(Boolean).join(" ") || undefined} />;
  return <div className={`ui-campo ${erro ? "ui-campo--erro" : ""}`}>
    {label && <label htmlFor={id}>{label}{required ? " *" : ""}</label>}
    {Icone || acao
      ? <div className={`ui-campo__controle ${Icone ? "ui-campo__controle--icone" : ""} ${acao ? "ui-campo__controle--acao" : ""}`}>
        {Icone && <Icone className="ui-campo__icone" size={16} aria-hidden="true" />}
        {input}
        {acao && <span className="ui-campo__acao">{acao}</span>}
      </div>
      : input}
    {ajuda && <small id={ajudaId}>{ajuda}</small>}
    {erro && <small className="ui-campo__erro" id={erroId}><AlertCircle size={14} aria-hidden="true" />{erro}</small>}
  </div>;
});

export default CampoTexto;
