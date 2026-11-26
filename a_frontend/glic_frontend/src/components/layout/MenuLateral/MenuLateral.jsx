import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, Receipt, LogOut, UsersRound, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { rotas } from "../../../constants/rotas";
import { textos } from "../../../constants/textos";
import { useAuth } from "../../../contexts/AuthContext";
import "./MenuLateral.css";

const itens = [
  { to: rotas.dashboard, label: textos.comuns.dashboard, Icon: LayoutDashboard },
  { to: rotas.estoque, label: textos.comuns.estoque, Icon: Package },
  { to: rotas.vendas, label: textos.comuns.vendas, Icon: Receipt }
];

export default function MenuLateral({ aberto = false, recolhido = false, onNavegar, onAlternarRecolhido, confirmarNavegacao }) {
  const { sair, usuario } = useAuth();
  const navigate = useNavigate();
  const rotuloAlternancia = recolhido ? textos.comuns.expandirMenu : textos.comuns.recolherMenu;
  const IconeAlternancia = recolhido ? PanelLeftOpen : PanelLeftClose;

  function encerrarSessao() {
    sair();
    onNavegar?.();
    navigate(rotas.login);
  }
  return (
    <nav className={`menu-lateral${aberto ? " menu-lateral--aberto" : ""}${recolhido ? " menu-lateral--recolhido" : ""}`} aria-label="Menu principal">
      <div className="menu-lateral__cabecalho">
        <div className="menu-lateral__marca"><img src="/assets/logo-oficina-dsom.png" alt="Oficina DSom" /></div>
        {onAlternarRecolhido && (
          <button className="menu-lateral__alternar" type="button" aria-label={rotuloAlternancia} title={rotuloAlternancia} onClick={onAlternarRecolhido}>
            <IconeAlternancia aria-hidden="true" size={19} />
          </button>
        )}
      </div>
      <div className="menu-lateral__links">
        {[...itens, ...(["GERENTE", "ADMIN"].includes(usuario?.perfil) ? [{ to: rotas.usuarios, label: "Usuários", Icon: UsersRound }] : [])].map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} onClick={evento => { if (!confirmarNavegacao?.(to)) evento.preventDefault(); else onNavegar?.(); }} title={recolhido ? label : undefined} className={({ isActive }) => `menu-lateral__item${isActive ? " menu-lateral__item--ativo" : ""}`}>
            <Icon aria-hidden="true" size={20} /><span className="menu-lateral__texto">{label}</span>
          </NavLink>
        ))}
      </div>
      <button className="menu-lateral__sair" type="button" onClick={encerrarSessao} aria-label={recolhido ? textos.comuns.sair : undefined} title={recolhido ? textos.comuns.sair : undefined}>
        <LogOut aria-hidden="true" size={20} /><span className="menu-lateral__texto">{textos.comuns.sair}</span>
      </button>
    </nav>
  );
}
