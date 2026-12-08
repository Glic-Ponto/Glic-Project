import { createContext, useContext, useMemo, useState } from "react";
import { autenticar, atualizarSenha as atualizarSenhaServico, atualizarUsuario, registrarUsuario } from "../features/autenticacao/model/authModel";

// A sessão fica no sessionStorage: recarregar a página mantém o login; fechar a aba encerra.
const CHAVE_SESSAO = "glic.sessao";
function lerSessao() {
  try {
    const bruto = window.sessionStorage.getItem(CHAVE_SESSAO);
    const sessao = bruto ? JSON.parse(bruto) : null;
    return sessao?.usuario?.id ? sessao : null;
  } catch {
    return null;
  }
}
function gravarSessao(sessao) {
  try {
    if (sessao) window.sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else window.sessionStorage.removeItem(CHAVE_SESSAO);
  } catch {
    // Sem acesso ao armazenamento: a sessão continua só em memória.
  }
}

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(lerSessao);

  function salvarSessao(novaSessao) {
    gravarSessao(novaSessao);
    setSessao(novaSessao);
  }

  async function entrar(email, senha) {
    const usuario = await autenticar(email, senha);
    salvarSessao({ usuario });
    return usuario;
  }

  async function trocarConta(email, senha) {
    return entrar(email, senha);
  }

  async function cadastrar(dados) {
    return registrarUsuario(dados);
  }

  async function atualizarPerfil(alteracoes) {
    if (!sessao?.usuario?.id) throw new Error("Sua sessão terminou. Entre novamente.");
    const usuario = await atualizarUsuario(sessao.usuario.id, alteracoes);
    salvarSessao({ ...sessao, usuario });
    return usuario;
  }

  async function alterarSenha(senhaAtual, senhaNova) {
    if (!sessao?.usuario?.id) throw new Error("Sua sessão terminou. Entre novamente.");
    return atualizarSenhaServico(sessao.usuario.id, senhaAtual, senhaNova);
  }

  // Usado quando a conta logada é alterada em outra tela (ex.: Usuários), para o cabeçalho refletir na hora.
  function sincronizarUsuario(usuario) {
    if (sessao?.usuario?.id === usuario?.id) salvarSessao({ ...sessao, usuario: { ...sessao.usuario, ...usuario } });
  }

  function sair() {
    salvarSessao(null);
  }

  const value = useMemo(() => ({
    usuario: sessao?.usuario ?? null,
    entrar,
    trocarConta,
    cadastrar,
    atualizarPerfil,
    alterarSenha,
    sincronizarUsuario,
    sair
  }), [sessao]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
