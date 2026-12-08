import { useRef, useState } from "react";
import { textos } from "../../../constants/textos";
import { criarUsuario, editarUsuario } from "../model/usuariosModel";

const emailValido = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** ViewModel do modal de cadastro/edição de usuário: dados, validação e envio ao Model. */
export function useFormularioUsuarioViewModel({ usuario, perfisPermitidos, onSalvo }) {
  const edicao = Boolean(usuario);
  const [dados, setDados] = useState(() => ({
    nome: usuario?.nome || "",
    email: usuario?.email || "",
    perfil: usuario?.perfil || perfisPermitidos[perfisPermitidos.length - 1],
    ativo: usuario ? usuario.ativo !== false : true,
    senha: "",
    confirmarSenha: ""
  }));
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const refs = { nome: useRef(null), email: useRef(null), perfil: useRef(null), senha: useRef(null), confirmarSenha: useRef(null) };

  function alterar(campo, valor) {
    setDados(atual => ({ ...atual, [campo]: valor }));
    setErros(atual => ({ ...atual, [campo]: "" }));
    setErro("");
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando) return;
    const novos = {};
    if (!dados.nome.trim()) novos.nome = textos.comuns.campoObrigatorio;
    if (!dados.email.trim()) novos.email = textos.comuns.campoObrigatorio;
    else if (!emailValido(dados.email.trim())) novos.email = textos.comuns.emailInvalido;
    if (!perfisPermitidos.includes(dados.perfil)) novos.perfil = "Selecione um perfil.";
    // No cadastro a senha é obrigatória; na edição, só se quiser redefinir.
    if (!edicao && !dados.senha) novos.senha = textos.comuns.campoObrigatorio;
    if ((dados.senha || !edicao) && !dados.confirmarSenha) novos.confirmarSenha = textos.comuns.campoObrigatorio;
    else if (dados.senha && dados.confirmarSenha !== dados.senha) novos.confirmarSenha = "As senhas não conferem.";
    setErros(novos);
    const primeiro = Object.keys(novos)[0];
    if (primeiro) { refs[primeiro].current?.focus(); return; }
    setEnviando(true);
    try {
      const salvo = edicao ? await editarUsuario(usuario.id, dados) : await criarUsuario(dados);
      onSalvo(salvo);
    } catch (falha) {
      setErro(falha.message || "Não foi possível salvar o usuário.");
    } finally {
      setEnviando(false);
    }
  }

  return { edicao, dados, erros, erro, enviando, refs, alterar, enviar };
}
