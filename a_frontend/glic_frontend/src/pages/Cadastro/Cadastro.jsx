import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Mail, User } from "lucide-react";
import { textos } from "../../constants/textos";
import { useAuth } from "../../contexts/AuthContext";
import { rotas } from "../../constants/rotas";
import CampoTexto from "../../components/ui/CampoTexto/CampoTexto";
import CampoSenha from "../../components/ui/CampoSenha/CampoSenha";
import Botao from "../../components/ui/Botao/Botao";
import Alerta from "../../components/ui/Alerta/Alerta";
import "./Cadastro.css";

const NIVEIS_SENHA = [["fraca", "Fraca"], ["fraca", "Fraca"], ["media", "Média"], ["boa", "Boa"], ["forte", "Forte"]];

function forcaDaSenha(senha) {
  const pontos = [senha.length >= 8, /[A-Z]/.test(senha) && /[a-z]/.test(senha), /\d/.test(senha), /[^A-Za-z0-9]/.test(senha)].filter(Boolean).length;
  const [nivel, rotulo] = NIVEIS_SENHA[pontos];
  return { pontos, nivel, rotulo };
}

export default function Cadastro() {
  const { cadastrar } = useAuth();
  const [dados, setDados] = useState({ nome: "", email: "", senha: "", confirmarSenha: "" });
  const [erros, setErros] = useState({});
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("sucesso");
  const [carregando, setCarregando] = useState(false);
  const refs = { nome: useRef(null), email: useRef(null), senha: useRef(null), confirmarSenha: useRef(null) };

  function alterar(campo, valor) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
    setErros((atual) => ({ ...atual, [campo]: "" }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setMensagem("");
    const novosErros = {};
    if (!dados.nome.trim()) novosErros.nome = textos.comuns.campoObrigatorio;
    if (!dados.email.trim()) novosErros.email = textos.comuns.campoObrigatorio;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) novosErros.email = textos.comuns.emailInvalido;
    if (!dados.senha) novosErros.senha = textos.comuns.campoObrigatorio;
    if (!dados.confirmarSenha) novosErros.confirmarSenha = textos.comuns.campoObrigatorio;
    if (dados.senha && dados.confirmarSenha && dados.senha !== dados.confirmarSenha) novosErros.confirmarSenha = textos.cadastro.erroSenha;
    setErros(novosErros);
    const primeiroErro = Object.keys(novosErros)[0];
    if (primeiroErro) {
      refs[primeiroErro].current?.focus();
      if (dados.senha && dados.confirmarSenha && dados.senha !== dados.confirmarSenha) {
        setTipoMensagem("erro");
        setMensagem(textos.cadastro.erroSenha);
      }
      return;
    }
    setCarregando(true);
    try {
      await cadastrar({ nome: dados.nome, email: dados.email, senha: dados.senha });
      setTipoMensagem("sucesso");
      setMensagem(textos.cadastro.sucesso);
      setDados({ nome: "", email: "", senha: "", confirmarSenha: "" });
    } catch (erro) {
      setTipoMensagem("erro");
      setMensagem(erro.message || textos.comuns.erroConexao);
    } finally {
      setCarregando(false);
    }
  }

  const forca = forcaDaSenha(dados.senha);

  return <section className="pagina-cadastro" aria-labelledby="cadastro-titulo">
    <header className="auth-cabecalho">
      <span className="auth-cabecalho__selo">{textos.cadastro.selo}</span>
      <h1 id="cadastro-titulo">{textos.cadastro.tituloDestaque}</h1>
      <p>{textos.cadastro.subtitulo}</p>
    </header>
    <form className="auth-formulario" onSubmit={enviar} noValidate>
      {mensagem && <Alerta variante={tipoMensagem}>{mensagem}</Alerta>}
      <CampoTexto ref={refs.nome} id="cadastro-nome" label={textos.cadastro.nome} icone={User} placeholder="Seu nome completo" valor={dados.nome} onChange={(evento) => alterar("nome", evento.target.value)} erro={erros.nome} autoComplete="name" desabilitado={carregando} required />
      <CampoTexto ref={refs.email} id="cadastro-email" label={textos.cadastro.email} tipo="email" icone={Mail} placeholder="voce@oficina.com" valor={dados.email} onChange={(evento) => alterar("email", evento.target.value)} erro={erros.email} autoComplete="email" desabilitado={carregando} required />
      <div className="pagina-cadastro__senhas">
        <div className="pagina-cadastro__senha">
          <CampoSenha ref={refs.senha} id="cadastro-senha" label={textos.cadastro.senha} placeholder="Crie uma senha" valor={dados.senha} onChange={(evento) => alterar("senha", evento.target.value)} erro={erros.senha} autoComplete="new-password" desabilitado={carregando} required />
          {dados.senha && <div className={`pagina-cadastro__forca pagina-cadastro__forca--${forca.nivel} pagina-cadastro__forca--${forca.pontos}`} aria-live="polite">
            <div className="pagina-cadastro__forca-barras" aria-hidden="true"><span /><span /><span /><span /></div>
            <small>Força da senha: <strong>{forca.rotulo}</strong></small>
          </div>}
        </div>
        <CampoSenha ref={refs.confirmarSenha} id="cadastro-confirmar-senha" label={textos.cadastro.confirmarSenha} placeholder="Repita a senha" valor={dados.confirmarSenha} onChange={(evento) => alterar("confirmarSenha", evento.target.value)} erro={erros.confirmarSenha} autoComplete="new-password" desabilitado={carregando} required />
      </div>
      <Botao tipo="submit" tamanho="grande" bloco className="auth-botao" carregando={carregando} desabilitado={carregando}>{textos.cadastro.criarConta}<ArrowRight size={16} aria-hidden="true" /></Botao>
    </form>
    <p className="auth-rodape">Já possui conta? <Link to={rotas.login}>Faça login</Link></p>
  </section>;
}
