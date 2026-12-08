import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { trilhas } from "../../../constants/navegacao";

const DESKTOP = "(min-width: 1024px)";
const ehDesktop = () => window.matchMedia?.(DESKTOP).matches ?? true;

/** ViewModel do cabeçalho: trilha da tela atual e botão do menu (recolhe no desktop, abre a gaveta no celular). */
export function useCabecalhoViewModel({ menuRecolhido, onAlternarMenu }) {
  const { pathname } = useLocation();
  const [gaveta, setGaveta] = useState(false);
  const [desktop, setDesktop] = useState(ehDesktop);

  useEffect(() => {
    const consulta = window.matchMedia?.(DESKTOP);
    if (!consulta) return undefined;
    const mudar = () => { setDesktop(consulta.matches); if (consulta.matches) setGaveta(false); };
    consulta.addEventListener("change", mudar);
    return () => consulta.removeEventListener("change", mudar);
  }, []);

  const trilha = trilhas[pathname] || trilhas["/dashboard"];
  const alternarMenu = () => (desktop ? onAlternarMenu() : setGaveta(true));
  const fecharGaveta = () => setGaveta(false);
  const menuExpandido = desktop ? !menuRecolhido : gaveta;
  const rotuloMenu = desktop ? (menuRecolhido ? "Mostrar menu principal" : "Recolher menu principal") : "Abrir menu principal";

  return { trilha, gaveta, alternarMenu, fecharGaveta, rotuloMenu, menuExpandido };
}
