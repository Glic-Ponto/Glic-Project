import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { rotas } from "../constants/rotas";
import { permissoes } from "../constants/permissoes";

export default function RotaPrivada() {
  const { usuario, estado, erroInicializacao, verificarSessao } = useAuth();
  const location = useLocation();
  if (estado === "verificando") return <main className="sessao-carregando" role="status">Verificando sessão…</main>;
  if (estado === "indisponivel") return <main className="sessao-carregando" role="alert"><p>{erroInicializacao}</p><button type="button" onClick={verificarSessao}>Tentar novamente</button></main>;
  if (!usuario) return <Navigate to={rotas.login} state={{ from: location }} replace />;
  const rotaDePermissao = location.pathname.startsWith(`${rotas.vendas}/`) ? rotas.vendas : location.pathname;
  const perfisPermitidos = permissoes[rotaDePermissao];
  if (perfisPermitidos && !perfisPermitidos.includes(usuario.perfil)) {
    return <Navigate to={rotas.dashboard} replace />;
  }
  return <Outlet />;
}
