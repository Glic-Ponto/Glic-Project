import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { rotas } from "../constants/rotas";
import { permissoes } from "../constants/permissoes";

export default function RotaPrivada() {
  const { usuario, restaurando } = useAuth();
  const location = useLocation();
  if (restaurando) return <div role="status" aria-live="polite">Restaurando sessão…</div>;
  if (!usuario) return <Navigate to={rotas.login} state={{ from: location }} replace />;
  const rotaDePermissao = location.pathname.startsWith(`${rotas.vendas}/`) ? rotas.vendas : location.pathname;
  const perfisPermitidos = permissoes[rotaDePermissao];
  if (perfisPermitidos && !perfisPermitidos.includes(usuario.perfil)) {
    return <Navigate to={rotas.dashboard} replace />;
  }
  return <Outlet />;
}
