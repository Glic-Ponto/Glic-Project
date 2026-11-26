import { Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import MenuLateral from "../MenuLateral/MenuLateral";
import Cabecalho from "../Cabecalho/Cabecalho";
import "./LayoutInterno.css";

export default function LayoutInterno() {
  const [acoesCabecalho, setAcoesCabecalho] = useState(null);
  const location = useLocation();
  const [menuRecolhido, setMenuRecolhido] = useState(() => localStorage.getItem("glic:menu-recolhido") === "true");

  useEffect(() => {
    localStorage.setItem("glic:menu-recolhido", String(menuRecolhido));
  }, [menuRecolhido]);

  return (
    <div className={`layout-interno${menuRecolhido ? " layout-interno--menu-recolhido" : ""}`}>
      <MenuLateral recolhido={menuRecolhido} onAlternarRecolhido={() => setMenuRecolhido((valor) => !valor)} confirmarNavegacao={destino => location.pathname !== "/nova-venda" || destino === "/nova-venda" || window.confirm("Sair da nova venda? Alterações não salvas podem ser perdidas.")} />
      <div className="layout-interno__principal">
        <Cabecalho acoesRef={setAcoesCabecalho} confirmarNavegacao={destino => location.pathname !== "/nova-venda" || destino === "/nova-venda" || window.confirm("Sair da nova venda? Alterações não salvas podem ser perdidas.")} />
        <main id="conteudo-principal" className="layout-interno__conteudo"><Outlet context={{ acoesCabecalho }} /></main>
      </div>
    </div>
  );
}
