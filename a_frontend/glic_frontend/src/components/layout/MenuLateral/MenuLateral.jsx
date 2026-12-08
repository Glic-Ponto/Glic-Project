import { NavLink, useLocation } from "react-router-dom";
import { LayoutGrid, LogOut, Package, ReceiptText, UsersRound } from "lucide-react";
import { rotas } from "../../../constants/rotas";
import { textos } from "../../../constants/textos";
import { useMenuLateralViewModel } from "./useMenuLateralViewModel";
import "./MenuLateral.css";

// Só as abas que existem no projeto; Usuários aparece apenas para quem tem permissão.
const itens = [
  { to: rotas.dashboard, label: textos.comuns.dashboard, Icon: LayoutGrid },
  { to: rotas.vendas, label: textos.comuns.vendas, Icon: ReceiptText, tambemAtivoEm: [rotas.novaVenda], selo: true },
  { to: rotas.estoque, label: textos.comuns.estoque, Icon: Package },
  { to: rotas.usuarios, label: "Usuários", Icon: UsersRound }
];

export default function MenuLateral({ aberto = false, onNavegar }) {
  const { totalVendas, podeAcessar, encerrarSessao } = useMenuLateralViewModel(onNavegar);
  const { pathname } = useLocation();
  const visiveis = itens.filter(item => podeAcessar(item.to));

  return (
    <nav className={`menu-lateral ${aberto ? "menu-lateral--aberto" : ""}`} aria-label="Menu principal">
      <div className="menu-lateral__marca">
        <img src="/assets/logo-oficina-dsom.png" alt="Oficina DSom" />
        <span>Gestão automotiva</span>
      </div>
      <div className="menu-lateral__secao">
        <p className="menu-lateral__titulo" id="menu-lateral-principal">Principal</p>
        <ul className="menu-lateral__links" aria-labelledby="menu-lateral-principal">
          {visiveis.map(({ to, label, Icon, tambemAtivoEm = [], selo }) => (
            <li key={to}>
              <NavLink to={to} onClick={onNavegar} className={({ isActive }) => `menu-lateral__item${isActive || tambemAtivoEm.includes(pathname) ? " menu-lateral__item--ativo" : ""}`}>
                <Icon aria-hidden="true" />
                <span className="menu-lateral__rotulo">{label}</span>
                {selo && totalVendas > 0 && <span className="menu-lateral__selo" title="Registros em Vendas (vendas pagas, aguardando pagamento e orçamentos)"><span className="menu-lateral__sr">, </span>{String(totalVendas).padStart(2, "0")}<span className="menu-lateral__sr"> registros em vendas</span></span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
      <div className="menu-lateral__rodape">
        <button className="menu-lateral__item menu-lateral__sair" type="button" onClick={encerrarSessao}><LogOut aria-hidden="true" /><span className="menu-lateral__rotulo">Sair da conta</span></button>
      </div>
    </nav>
  );
}
