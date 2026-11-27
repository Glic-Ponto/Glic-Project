import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { autenticar, atualizarSenha as atualizarSenhaServico, atualizarUsuario, encerrarSessao, recuperarSessao, registrarUsuario } from "../services/authService";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [estado, setEstado] = useState("verificando");
  const [erroInicializacao, setErroInicializacao] = useState("");

  const verificarSessao = useCallback(async () => {
    setEstado("verificando");
    setErroInicializacao("");
    try {
      const recuperado = await recuperarSessao();
      setUsuario(recuperado);
      setEstado(recuperado ? "autenticado" : "anonimo");
    } catch {
      setErroInicializacao("Não foi possível verificar a sessão. Confira sua conexão e tente novamente.");
      setEstado("indisponivel");
    }
  }, []);

  useEffect(() => { verificarSessao(); }, [verificarSessao]);

  async function entrar(email, senha) {
    const autenticado = await autenticar(email, senha);
    setUsuario(autenticado);
    setEstado("autenticado");
    setErroInicializacao("");
    return autenticado;
  }

  async function trocarConta(email, senha) { return entrar(email, senha); }
  async function cadastrar(dados) { return registrarUsuario(dados); }

  async function atualizarPerfil(alteracoes) {
    if (!usuario?.id) throw new Error("Sessão não encontrada.");
    const atualizado = await atualizarUsuario(usuario.id, alteracoes);
    setUsuario(atualizado);
    return atualizado;
  }

  async function alterarSenha(senhaAtual, senhaNova) {
    if (!usuario?.id) throw new Error("Sessão não encontrada.");
    return atualizarSenhaServico(usuario.id, senhaAtual, senhaNova);
  }

  async function sair() {
    try { await encerrarSessao(); }
    finally { setUsuario(null); setEstado("anonimo"); }
  }

  const value = useMemo(() => ({ usuario, estado, erroInicializacao, verificarSessao, entrar, trocarConta, cadastrar, atualizarPerfil, alterarSenha, sair }), [usuario, estado, erroInicializacao, verificarSessao]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
