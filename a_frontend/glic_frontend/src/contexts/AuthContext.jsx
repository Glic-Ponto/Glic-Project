import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { autenticar, atualizarSenha as atualizarSenhaServico, atualizarUsuario, criarSessao, registrarUsuario } from "../services/authService";
import { obterUsuario } from "../services/usuariosService";

const AuthContext = createContext(null);
const CHAVE_SESSAO = "glic.session.v1";

function persistirSessao(usuario) {
  window.sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ userId: usuario.id }));
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [restaurando, setRestaurando] = useState(true);

  useEffect(() => {
    let ativo = true;
    async function restaurar() {
      try {
        const salvo = window.sessionStorage.getItem(CHAVE_SESSAO);
        if (!salvo) return;
        const dados = JSON.parse(salvo);
        if (!Number.isInteger(dados?.userId) || dados.userId <= 0) throw new Error("Sessão inválida");
        const usuario = await obterUsuario(dados.userId);
        if (!usuario.ativo) throw new Error("Conta inativa");
        if (ativo) setSessao(criarSessao(usuario));
      } catch {
        window.sessionStorage.removeItem(CHAVE_SESSAO);
      } finally {
        if (ativo) setRestaurando(false);
      }
    }
    restaurar();
    return () => { ativo = false; };
  }, []);

  function salvarSessao(usuario) {
    persistirSessao(usuario);
    setSessao(criarSessao(usuario));
  }

  async function entrar(email, senha) {
    const usuario = await autenticar(email, senha);
    salvarSessao(usuario);
    return usuario;
  }

  async function trocarConta(email, senha, idEsperado) {
    // Só substitui a conta depois da validação positiva da API.
    const usuario = await autenticar(email, senha);
    if (usuario.id !== idEsperado) throw new Error("A API autenticou uma conta diferente da selecionada.");
    salvarSessao(usuario);
    return usuario;
  }

  async function cadastrar(dados) { return registrarUsuario(dados); }

  async function atualizarPerfil(alteracoes) {
    if (!sessao?.usuario?.id) throw new Error("Sessão indisponível. Entre novamente.");
    const usuario = await atualizarUsuario(sessao.usuario.id, alteracoes);
    setSessao(criarSessao(usuario));
    return usuario;
  }

  const revalidarPerfil = useCallback(async () => {
    const id = sessao?.usuario?.id;
    if (!id) throw new Error("Sessão indisponível. Entre novamente.");
    try {
      const usuario = await obterUsuario(id);
      if (!usuario.ativo) {
        window.sessionStorage.removeItem(CHAVE_SESSAO);
        setSessao(null);
        throw new Error("Esta conta está inativa e não pode ser acessada.");
      }
      setSessao(criarSessao(usuario));
      return usuario;
    } catch (erro) {
      if (erro.status === 404) {
        window.sessionStorage.removeItem(CHAVE_SESSAO);
        setSessao(null);
      }
      throw erro;
    }
  }, [sessao?.usuario?.id]);

  async function alterarSenha(senhaAtual, senhaNova) {
    if (!sessao?.usuario?.id) throw new Error("Sessão indisponível. Entre novamente.");
    return atualizarSenhaServico(sessao.usuario.id, senhaAtual, senhaNova);
  }

  function sair() {
    window.sessionStorage.removeItem(CHAVE_SESSAO);
    setSessao(null);
  }

  const value = useMemo(() => ({
    usuario: sessao?.usuario ?? null,
    token: null,
    restaurando,
    entrar,
    trocarConta,
    cadastrar,
    atualizarPerfil,
    revalidarPerfil,
    alterarSenha,
    sair
  }), [sessao, restaurando]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
