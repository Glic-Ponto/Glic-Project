import { Fragment } from "react";
import { ChevronRight, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import MenuPerfil from "../MenuPerfil/MenuPerfil";
import MenuLateral from "../MenuLateral/MenuLateral";
import Notificacoes from "../Notificacoes/Notificacoes";
import { useCabecalhoViewModel } from "./useCabecalhoViewModel";
import "./Cabecalho.css";

/** Cabeçalho das telas internas: botão do menu, trilha da tela, ações da página, notificações e conta. */
export default function Cabecalho({ acoesRef, menuRecolhido, onAlternarMenu }) {
  const { trilha, gaveta, alternarMenu, fecharGaveta, rotuloMenu, menuExpandido } = useCabecalhoViewModel({ menuRecolhido, onAlternarMenu });
  return (
    <>
      <header className="cabecalho">
        <button className="cabecalho__menu" type="button" aria-label={rotuloMenu} aria-expanded={menuExpandido} onClick={alternarMenu}><Menu aria-hidden="true" /></button>
        <nav className="cabecalho__trilha" aria-label="Você está em">
          <ol>
            {trilha.map((item, indice) => {
              const atual = indice === trilha.length - 1;
              return <Fragment key={item.rotulo}>
                {indice > 0 && <li className="cabecalho__separador" aria-hidden="true"><ChevronRight /></li>}
                <li>{atual
                  ? <h1 className="cabecalho__atual" id="titulo-pagina" aria-current="page">{item.rotulo}</h1>
                  : item.to ? <Link to={item.to}>{item.rotulo}</Link> : <span>{item.rotulo}</span>}</li>
              </Fragment>;
            })}
          </ol>
        </nav>
        <div className="cabecalho__acoes" ref={acoesRef} />
        <div className="cabecalho__conta">
          <Notificacoes />
          <span className="cabecalho__divisor" aria-hidden="true" />
          <MenuPerfil />
        </div>
      </header>
      {gaveta && <><button className="cabecalho__fundo" aria-label="Fechar menu principal" onClick={fecharGaveta} /><MenuLateral aberto onNavegar={fecharGaveta} /></>}
    </>
  );
}
