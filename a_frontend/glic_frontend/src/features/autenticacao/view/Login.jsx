import { Link } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { rotas } from "../../../constants/rotas";
import { textos } from "../../../constants/textos";
import CampoTexto from "../../../components/ui/CampoTexto/CampoTexto";
import CampoSenha from "../../../components/ui/CampoSenha/CampoSenha";
import Botao from "../../../components/ui/Botao/Botao";
import Alerta from "../../../components/ui/Alerta/Alerta";
import { useLoginViewModel } from "../viewmodel/useLoginViewModel";
import "./Login.css";

export default function Login() {
  const { email, setEmail, senha, setSenha, erros, erroAutenticacao, carregando, emailRef, senhaRef, enviar } = useLoginViewModel();

  return <section className="pagina-login" aria-labelledby="login-titulo">
    <header className="auth-cabecalho">
      <span className="auth-cabecalho__selo">{textos.login.selo}</span>
      <h1 id="login-titulo">{textos.login.tituloDestaque}</h1>
      <p>{textos.login.subtitulo}</p>
    </header>
    <form className="auth-formulario" onSubmit={enviar} noValidate>
      {erroAutenticacao && <Alerta variante="erro">{erroAutenticacao}</Alerta>}
      <CampoTexto ref={emailRef} id="login-email" label={textos.login.email} tipo="email" icone={Mail} placeholder="voce@oficina.com" valor={email} onChange={(evento) => setEmail(evento.target.value)} erro={erros.email} autoComplete="username" desabilitado={carregando} required />
      <CampoSenha ref={senhaRef} id="login-senha" label={textos.login.senha} placeholder="Sua senha" valor={senha} onChange={(evento) => setSenha(evento.target.value)} erro={erros.senha} autoComplete="current-password" desabilitado={carregando} required />
      <Botao tipo="submit" tamanho="grande" bloco className="auth-botao" desabilitado={carregando} carregando={carregando}>{textos.login.entrar}<ArrowRight size={16} aria-hidden="true" /></Botao>
    </form>
    <p className="auth-rodape">Não possui conta? <Link to={rotas.cadastro}>Cadastre-se agora</Link></p>
  </section>;
}
