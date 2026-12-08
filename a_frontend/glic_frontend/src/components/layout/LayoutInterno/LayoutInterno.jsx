import { Outlet } from "react-router-dom";
import { useState } from "react";
import MenuLateral from "../MenuLateral/MenuLateral";
import Cabecalho from "../Cabecalho/Cabecalho";
import "./LayoutInterno.css";

// Preferência da aba atual: o menu continua recolhido ao recarregar a página.
const CHAVE_MENU = "glic.menuRecolhido";
const lerRecolhido = () => { try { return window.sessionStorage.getItem(CHAVE_MENU) === "1"; } catch { return false; } };

export default function LayoutInterno() {
  const [acoesCabecalho, setAcoesCabecalho] = useState(null);
  const [menuRecolhido, setMenuRecolhido] = useState(lerRecolhido);
  function alternarMenu() {
    setMenuRecolhido(atual => {
      try { window.sessionStorage.setItem(CHAVE_MENU, atual ? "0" : "1"); } catch { /* sem armazenamento: vale só nesta visita */ }
      return !atual;
    });
  }
  return (
    <div className={`layout-interno${menuRecolhido ? " layout-interno--menu-recolhido" : ""}`}>
      <MenuLateral />
      <div className="layout-interno__principal">
        <Cabecalho acoesRef={setAcoesCabecalho} menuRecolhido={menuRecolhido} onAlternarMenu={alternarMenu} />
        <main id="conteudo-principal" className="layout-interno__conteudo"><Outlet context={{ acoesCabecalho }} /></main>
      </div>
    </div>
  );
}
