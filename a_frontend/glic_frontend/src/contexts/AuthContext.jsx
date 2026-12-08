import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { autenticar, atualizarSenha as atualizarSenhaServico, atualizarUsuario, registrarUsuario } from "../features/autenticacao/model/authModel";
import { obterUsuario } from "../features/usuarios/model/usuariosModel";

// A sessão guarda só o id do usuário no sessionStorage. Ao recarregar, a conta é consultada
// novamente na API: dados atualizados, e conta removida ou inativa encerra a sessão.
const CHAVE_SESSAO = "glic.session.v1";

function gravarSessao(usuario) {
  try {
    if (usuario?.id) window.sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ userId: usuario.id }));
    else window.sessionStorage.removeItem(CHAVE_SESSAO);
  } catch {
    // Sem acesso ao armazenamento: a sessão continua só em memória.
  }
}

const AuthContext = createContext(null);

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
        if (!usuario?.ativo) throw new Error("Conta inativa");
        if (ativo) setSessao({ usuario });
      } catch {
        gravarSessao(null);
      } finally {
        if (ativo) setRestaurando(false);
      }
    }
    restaurar();
    return () => { ativo = false; };
  }, []);

  function salvarSessao(usuario) {
    gravarSessao(usuario);
    setSessao(usuario ? { usuario } : null);
  }

  async function entrar(email, senha) {
    const usuario = await autenticar(email, senha);
    salvarSessao(usuario);
    return usuario;
  }

  // Só substitui a conta depois que a API confirma as credenciais da conta escolhida.
  async function trocarConta(email, senha, idEsperado) {
    const usuario = await autenticar(email, senha);
    if (idEsperado != null && usuario.id !== idEsperado) throw new Error("A API autenticou uma conta diferente da selecionada.");
    salvarSessao(usuario);
    return usuario;
  }

  async function cadastrar(dados) {
    return registrarUsuario(dados);
  }

  async function atualizarPerfil(alteracoes) {
    if (!sessao?.usuario?.id) throw new Error("Sua sessão terminou. Entre novamente.");
    const usuario = await atualizarUsuario(sessao.usuario.id, alteracoes);
    salvarSessao(usuario);
    return usuario;
  }

  // Consulta a conta logada de novo na API (ex.: ao abrir o perfil).
  const revalidarPerfil = useCallback(async () => {
    const id = sessao?.usuario?.id;
    if (!id) throw new Error("Sua sessão terminou. Entre novamente.");
    try {
      const usuario = await obterUsuario(id);
      if (!usuario.ativo) {
        salvarSessao(null);
        throw new Error("Esta conta está inativa e não pode ser acessada.");
      }
      setSessao({ usuario });
      return usuario;
    } catch (erro) {
      if (erro.status === 404) salvarSessao(null);
      throw erro;
    }
  }, [sessao?.usuario?.id]);

  async function alterarSenha(senhaAtual, senhaNova) {
    if (!sessao?.usuario?.id) throw new Error("Sua sessão terminou. Entre novamente.");
    return atualizarSenhaServico(sessao.usuario.id, senhaAtual, senhaNova);
  }

  // Usado quando a conta logada é alterada em outra tela (ex.: Usuários), para o cabeçalho refletir na hora.
  function sincronizarUsuario(usuario) {
    if (sessao?.usuario?.id === usuario?.id) setSessao({ usuario: { ...sessao.usuario, ...usuario } });
  }

  function sair() {
    salvarSessao(null);
  }

  const value = useMemo(() => ({
    usuario: sessao?.usuario ?? null,
    restaurando,
    entrar,
    trocarConta,
    cadastrar,
    atualizarPerfil,
    revalidarPerfil,
    alterarSenha,
    sincronizarUsuario,
    sair
  }), [sessao, restaurando, revalidarPerfil]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
