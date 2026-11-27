import { useState } from "react";
import { Menu } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { textos } from "../../../constants/textos";
import { rotas } from "../../../constants/rotas";
import MenuPerfil from "../MenuPerfil/MenuPerfil";
import MenuLateral from "../MenuLateral/MenuLateral";
import "./Cabecalho.css";

const titulos = {
  "/dashboard": textos.dashboard.titulo,
  "/nova-venda": textos.novaVenda.titulo,
  "/vendas": textos.vendas.titulo,
  "/estoque": textos.estoque.titulo,
  "/usuarios": textos.usuarios.titulo,
  "/perfil": textos.perfil.titulo
};

export default function Cabecalho({ acoesRef }) {
  const [menuAberto, setMenuAberto] = useState(false);
  const location = useLocation();
  const titulo = titulos[location.pathname] || textos.dashboard.titulo;
  const fluxoVenda = location.pathname === rotas.novaVenda;
  return (
    <>
      <header className="cabecalho">
        <button className="cabecalho__menu" type="button" aria-label={textos.comuns.abrirMenu} aria-expanded={menuAberto} onClick={() => setMenuAberto(true)}><Menu aria-hidden="true" /></button>
        {fluxoVenda ? <nav className="cabecalho__trilha" aria-label="Navegação estrutural"><Link to={rotas.dashboard}>Comercial</Link><span aria-hidden="true">›</span><Link to={rotas.vendas}>Vendas</Link><span aria-hidden="true">›</span><span aria-current="page">{titulo}</span></nav> : <h1 className="cabecalho__titulo" id="titulo-pagina">{titulo}</h1>}
        <div className="cabecalho__acoes" ref={acoesRef} />
        <MenuPerfil />
      </header>
      {menuAberto && <><button className="cabecalho__fundo" aria-label={textos.comuns.fecharMenu} onClick={() => setMenuAberto(false)} /><MenuLateral aberto onNavegar={() => setMenuAberto(false)} /></>}
    </>
  );
}
