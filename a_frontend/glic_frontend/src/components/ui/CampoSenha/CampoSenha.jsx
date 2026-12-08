import { forwardRef, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import CampoTexto from "../CampoTexto/CampoTexto";
import "./CampoSenha.css";

/** Campo de senha com botão para mostrar/ocultar o texto digitado. */
const CampoSenha = forwardRef(function CampoSenha(props, ref) {
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;
  return <CampoTexto {...props} ref={ref} tipo={visivel ? "text" : "password"} icone={Lock} acao={
    <button type="button" className="ui-campo-senha__alternar" onClick={() => setVisivel((atual) => !atual)} aria-label={visivel ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visivel} disabled={props.desabilitado}>
      <Icone size={16} aria-hidden="true" />
    </button>
  } />;
});

export default CampoSenha;
