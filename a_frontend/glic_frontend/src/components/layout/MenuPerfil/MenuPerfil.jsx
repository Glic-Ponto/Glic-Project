import { useEffect, useRef, useState } from "react";
import { ChevronDown, UserRound, ArrowLeftRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { rotas } from "../../../constants/rotas";
import { textos } from "../../../constants/textos";
import { rotulosPerfil } from "../../../constants/permissoes";
import Avatar from "../../ui/Avatar/Avatar";
import TrocarContaModal from "./TrocarContaModal";
import "./MenuPerfil.css";

export default function MenuPerfil() {
  const { usuario } = useAuth();
  const [aberto, setAberto] = useState(false);
  const [trocaAberta, setTrocaAberta] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function fechar(evento) {
      if (evento.key === "Escape") setAberto(false);
      if (evento.type === "pointerdown" && ref.current && !ref.current.contains(evento.target)) setAberto(false);
    }
    document.addEventListener("keydown", fechar);
    document.addEventListener("pointerdown", fechar);
    return () => {
      document.removeEventListener("keydown", fechar);
      document.removeEventListener("pointerdown", fechar);
    };
  }, []);

  function trocarConta() {
    setAberto(false);
    setTrocaAberta(true);
  }

  return (
    <div className="menu-perfil" ref={ref}>
      <button className="menu-perfil__gatilho" type="button" aria-expanded={aberto} aria-haspopup="menu" aria-label={`Menu da conta de ${usuario?.nome || "usuário"}`} onClick={() => setAberto((valor) => !valor)}>
        <UserRound className="menu-perfil__icone" aria-hidden="true" />
        <span className="menu-perfil__identificacao"><strong>{usuario?.nome || ""}</strong><span>{rotulosPerfil[usuario?.perfil] || ""}</span></span>
        <ChevronDown className="menu-perfil__seta" aria-hidden="true" />
      </button>
      {aberto && <div className="menu-perfil__painel" role="menu">
        <div className="menu-perfil__usuario"><Avatar nome={usuario?.nome || ""} src={usuario?.foto} tamanho="pequeno" /><div><strong>{usuario?.nome || ""}</strong><span>{rotulosPerfil[usuario?.perfil] || ""}</span></div></div>
        <Link role="menuitem" to={rotas.perfil} onClick={() => setAberto(false)}><UserRound size={18} aria-hidden="true" />{textos.comuns.perfil}</Link>
        <button role="menuitem" type="button" onClick={trocarConta}><ArrowLeftRight size={18} aria-hidden="true" />{textos.comuns.trocarConta}</button>
      </div>}
      {trocaAberta && <TrocarContaModal onFechar={() => setTrocaAberta(false)} />}
    </div>
  );
}
