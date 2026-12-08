import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { rotas } from "../../../constants/rotas";
import { textos } from "../../../constants/textos";

const emailValido = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** ViewModel da tela de login: estado do formulário, validação e autenticação. */
export function useLoginViewModel() {
  const { entrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erros, setErros] = useState({});
  const [erroAutenticacao, setErroAutenticacao] = useState("");
  const [carregando, setCarregando] = useState(false);
  const emailRef = useRef(null);
  const senhaRef = useRef(null);

  async function enviar(evento) {
    evento.preventDefault();
    const novosErros = {};
    if (!email.trim()) novosErros.email = textos.comuns.campoObrigatorio;
    else if (!emailValido(email)) novosErros.email = textos.comuns.emailInvalido;
    if (!senha) novosErros.senha = textos.comuns.campoObrigatorio;
    setErros(novosErros);
    setErroAutenticacao("");
    if (Object.keys(novosErros).length) {
      (novosErros.email ? emailRef : senhaRef).current?.focus();
      return;
    }
    setCarregando(true);
    try {
      await entrar(email, senha);
      // Volta para a página que pediu login (ex.: link direto de um comprovante).
      const destino = location.state?.from;
      navigate(destino ? `${destino.pathname}${destino.search || ""}${destino.hash || ""}` : rotas.dashboard, { replace: true });
    } catch (erro) {
      setErroAutenticacao(erro.message || textos.login.erroAutenticacao);
    } finally {
      setCarregando(false);
    }
  }

  return { email, setEmail, senha, setSenha, erros, erroAutenticacao, carregando, emailRef, senhaRef, enviar };
}
