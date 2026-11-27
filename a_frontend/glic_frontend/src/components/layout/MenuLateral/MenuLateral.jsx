import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, Receipt, LogOut, UsersRound } from "lucide-react";
import { rotas } from "../../../constants/rotas";
import { textos } from "../../../constants/textos";
import { useAuth } from "../../../contexts/AuthContext";
import "./MenuLateral.css";

const itens = [
  { to: rotas.dashboard, label: textos.comuns.dashboard, Icon: LayoutDashboard },
  { to: rotas.estoque, label: textos.comuns.estoque, Icon: Package },
  { to: rotas.vendas, label: textos.comuns.vendas, Icon: Receipt }
];

export default function MenuLateral({ aberto = false, onNavegar }) {
  const { sair, usuario } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  async function encerrarSessao() {
    try { await sair(); }
    finally { onNavegar?.(); navigate(rotas.login, { replace: true }); }
  }
  return (
    <nav className={`menu-lateral ${aberto ? "menu-lateral--aberto" : ""}`} aria-label="Menu principal">
      <div className="menu-lateral__marca"><img src="/assets/logo-oficina-dsom.png" alt="Oficina DSom" /></div>
      <div className="menu-lateral__links">
        {[...itens, ...(["GERENTE", "ADMIN"].includes(usuario?.perfil) ? [{ to: rotas.usuarios, label: "Usuários", Icon: UsersRound }] : [])].map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} onClick={onNavegar} className={({ isActive }) => `menu-lateral__item${isActive || (to === rotas.vendas && location.pathname === rotas.novaVenda) ? " menu-lateral__item--ativo" : ""}`}>
            <Icon aria-hidden="true" size={20} /><span>{label}</span>
          </NavLink>
        ))}
      </div>
      <button className="menu-lateral__sair" type="button" onClick={encerrarSessao}><LogOut aria-hidden="true" size={18} />{textos.comuns.sair}</button>
    </nav>
  );
}
