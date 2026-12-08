import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { textos } from "../../../constants/textos";
import { useAuth } from "../../../contexts/AuthContext";

const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAXIMO_FOTO = 2 * 1024 * 1024;

/** ViewModel da tela Perfil: estado, regras e chamadas ao Model. A View só exibe. */
export function usePerfilViewModel() {
  const { usuario, atualizarPerfil, alterarSenha, revalidarPerfil } = useAuth();
  const location = useLocation();
  const [dados, setDados] = useState({ nome: usuario?.nome || "", email: usuario?.email || "" });
  const [senhas, setSenhas] = useState({ atual: "", nova: "", confirmar: "" });
  const [foto, setFoto] = useState(usuario?.foto || "");
  const [errosDados, setErrosDados] = useState({});
  const [errosSenha, setErrosSenha] = useState({});
  const [mensagemDados, setMensagemDados] = useState("");
  const [mensagemSenha, setMensagemSenha] = useState("");
  const [tipoDados, setTipoDados] = useState("sucesso");
  const [tipoSenha, setTipoSenha] = useState("sucesso");
  const [carregandoDados, setCarregandoDados] = useState(false);
  const [carregandoSenha, setCarregandoSenha] = useState(false);
  const [mensagemFoto, setMensagemFoto] = useState("");
  const [tipoFoto, setTipoFoto] = useState("sucesso");
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);
  const [removendoFoto, setRemovendoFoto] = useState(false);
  const [carregandoFoto, setCarregandoFoto] = useState(false);
  const nomeRef = useRef(null);
  const emailRef = useRef(null);
  const senhaAtualRef = useRef(null);
  const senhaNovaRef = useRef(null);
  const confirmarRef = useRef(null);
  const inputFotoRef = useRef(null);
  const segurancaRef = useRef(null);

  useEffect(() => {
    setDados({ nome: usuario?.nome || "", email: usuario?.email || "" });
    setFoto(usuario?.foto || "");
  }, [usuario]);

  // Ao abrir o perfil, busca a conta de novo na API para mostrar nome, e-mail e foto atualizados.
  useEffect(() => {
    revalidarPerfil().catch((erro) => { setTipoDados("erro"); setMensagemDados(erro.message || textos.comuns.erroConexao); });
  }, [revalidarPerfil]);

  useEffect(() => {
    if (location.hash === "#seguranca") {
      segurancaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      senhaAtualRef.current?.focus({ preventScroll: true });
    }
  }, [location.hash]);

  function alterarDados(campo, valor) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
    setErrosDados((atual) => ({ ...atual, [campo]: "" }));
  }

  function alterarSenhas(campo, valor) {
    setSenhas((atual) => ({ ...atual, [campo]: valor }));
    setErrosSenha((atual) => ({ ...atual, [campo]: "" }));
  }

  async function salvarDados(evento) {
    evento.preventDefault();
    setMensagemDados("");
    const novosErros = {};
    if (!dados.nome.trim()) novosErros.nome = textos.comuns.campoObrigatorio;
    if (!dados.email.trim()) novosErros.email = textos.comuns.campoObrigatorio;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) novosErros.email = textos.comuns.emailInvalido;
    setErrosDados(novosErros);
    const primeiroErro = Object.keys(novosErros)[0];
    if (primeiroErro) { (primeiroErro === "nome" ? nomeRef : emailRef).current?.focus(); return; }
    setCarregandoDados(true);
    try {
      await atualizarPerfil({ nome: dados.nome.trim(), email: dados.email.trim(), foto });
      setTipoDados("sucesso");
      setMensagemDados(textos.perfil.sucessoDados);
    } catch (erro) {
      setTipoDados("erro");
      setMensagemDados(erro.message || textos.comuns.erroConexao);
    } finally { setCarregandoDados(false); }
  }

  async function salvarSenha(evento) {
    evento.preventDefault();
    setMensagemSenha("");
    const novosErros = {};
    if (!senhas.atual) novosErros.atual = textos.comuns.campoObrigatorio;
    if (!senhas.nova) novosErros.nova = textos.comuns.campoObrigatorio;
    if (!senhas.confirmar) novosErros.confirmar = textos.comuns.campoObrigatorio;
    else if (senhas.nova && senhas.nova !== senhas.confirmar) novosErros.confirmar = textos.perfil.erroSenha;
    setErrosSenha(novosErros);
    const primeiroErro = Object.keys(novosErros)[0];
    if (primeiroErro) {
      ({ atual: senhaAtualRef, nova: senhaNovaRef, confirmar: confirmarRef })[primeiroErro].current?.focus();
      if (senhas.nova && senhas.confirmar && senhas.nova !== senhas.confirmar) { setTipoSenha("erro"); setMensagemSenha(textos.perfil.erroSenha); }
      return;
    }
    setCarregandoSenha(true);
    try {
      await alterarSenha(senhas.atual, senhas.nova);
      setTipoSenha("sucesso");
      setMensagemSenha(textos.perfil.sucessoSenha);
      setSenhas({ atual: "", nova: "", confirmar: "" });
    } catch (erro) {
      setTipoSenha("erro");
      setMensagemSenha(erro.message || textos.comuns.erroConexao);
      if (erro.message === textos.perfil.erroSenhaAtual) {
        setErrosSenha((atual) => ({ ...atual, atual: textos.perfil.erroSenhaAtual }));
        senhaAtualRef.current?.focus();
      }
    } finally { setCarregandoSenha(false); }
  }

  function selecionarFoto(evento) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    setMensagemFoto("");
    if (!TIPOS_FOTO.includes(arquivo.type) || arquivo.size > TAMANHO_MAXIMO_FOTO) {
      evento.target.value = "";
      setTipoFoto("erro");
      setMensagemFoto("Escolha uma imagem JPG, PNG ou WebP de até 2 MB.");
      return;
    }
    setCarregandoFoto(true);
    const leitor = new FileReader();
    leitor.onload = () => {
      setFoto(String(leitor.result || ""));
      setTipoFoto("sucesso");
      setMensagemFoto("Imagem selecionada. Salve as informações pessoais para persistir a foto.");
      setCarregandoFoto(false);
    };
    leitor.onerror = () => {
      setTipoFoto("erro");
      setMensagemFoto("Não foi possível ler a imagem. Tente outro arquivo.");
      setCarregandoFoto(false);
    };
    leitor.readAsDataURL(arquivo);
  }

  function removerFoto() {
    setConfirmarRemocao(true);
  }

  async function confirmarRemocaoFoto() {
    setRemovendoFoto(true);
    setMensagemFoto("");
    try {
      // Remove no backend mantendo o nome e o e-mail já salvos.
      await atualizarPerfil({ nome: usuario?.nome || "", email: usuario?.email || "", foto: "" });
      setFoto("");
      if (inputFotoRef.current) inputFotoRef.current.value = "";
      setTipoFoto("sucesso");
      setMensagemFoto(textos.perfil.sucessoRemoverFoto);
    } catch (erro) {
      setTipoFoto("erro");
      setMensagemFoto(erro.message || textos.comuns.erroConexao);
    } finally {
      setRemovendoFoto(false);
      setConfirmarRemocao(false);
    }
  }

  return { usuario, dados, senhas, foto, errosDados, errosSenha, mensagemDados, mensagemSenha, tipoDados, tipoSenha, carregandoDados, carregandoSenha, mensagemFoto, tipoFoto, confirmarRemocao, setConfirmarRemocao, removendoFoto, carregandoFoto, nomeRef, emailRef, senhaAtualRef, senhaNovaRef, confirmarRef, inputFotoRef, segurancaRef, alterarDados, alterarSenhas, salvarDados, salvarSenha, selecionarFoto, removerFoto, confirmarRemocaoFoto };
}
