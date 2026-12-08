import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { rotas } from "../../constants/rotas";
import useProgressoRolagem from "../../hooks/useProgressoRolagem";
import "./Inicio.css";

// three.js só é baixado nesta tela, sem pesar no login e nas telas internas.
const Carro3D = lazy(() => import("../../components/inicio/Carro3D/Carro3D"));

// Mede até onde o texto de abertura vai (em fração da tela) para o carro não ficar por cima dele.
function useTopoLivre(ref) {
  const [topo, setTopo] = useState(0.4);
  useEffect(() => {
    const elemento = ref.current;
    if (!elemento) return undefined;
    const medir = () => setTopo((elemento.offsetTop + elemento.offsetHeight) / window.innerHeight);
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    window.addEventListener("resize", medir);
    medir();
    return () => { observador.disconnect(); window.removeEventListener("resize", medir); };
  }, [ref]);
  return topo;
}

export default function Inicio() {
  const trilhaRef = useRef(null);
  const textoRef = useRef(null);
  const progresso = useProgressoRolagem(trilhaRef);
  const topoLivre = useTopoLivre(textoRef);
  const fase = progresso < 0.22 ? "inicio" : progresso < 0.7 ? "explodido" : "fim";

  return <div className="inicio">
    <header className="inicio-topo">
      <Link to="/" className="inicio-topo__marca" aria-label="Oficina DSom — início"><img src="/assets/logo-oficina-dsom.png" alt="Oficina DSom" /></Link>
      <nav className="inicio-topo__acoes" aria-label="Acesso">
        <Link to={rotas.login} className="inicio-botao inicio-botao--fantasma">Entrar</Link>
        <Link to={rotas.cadastro} className="inicio-botao inicio-botao--primario">Criar conta</Link>
      </nav>
    </header>

    {/* Duas telas de altura: a primeira apresenta, a rolagem desmonta/remonta o carro, a segunda leva ao acesso. */}
    <div className="inicio-trilha" ref={trilhaRef}>
      <section className="inicio-palco" aria-labelledby="inicio-titulo">
        <div className="inicio-palco__brilho" aria-hidden="true" />
        <Suspense fallback={null}><Carro3D progresso={progresso} topoLivre={topoLivre} /></Suspense>

        <div ref={textoRef} className={`inicio-texto ${fase === "inicio" ? "inicio-texto--visivel" : ""}`}>
          <p className="inicio-selo">Sistema interno</p>
          <h1 id="inicio-titulo">Gestão da oficina, <span>peça por peça.</span></h1>
          <p className="inicio-texto__apoio">Vendas, estoque e financeiro da Oficina DSom em um só lugar.</p>
          <Link to={rotas.login} className="inicio-botao inicio-botao--primario inicio-botao--cta">Acessar sistema <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>

        <p className={`inicio-legenda ${fase === "explodido" ? "inicio-legenda--visivel" : ""}`} aria-hidden={fase !== "explodido"}>Cada detalhe sob controle</p>

        <div className={`inicio-final ${fase === "fim" ? "inicio-final--visivel" : ""}`} aria-hidden={fase !== "fim"}>
          <h2>Pronto para começar?</h2>
          <div className="inicio-final__acoes">
            <Link to={rotas.login} className="inicio-botao inicio-botao--primario" tabIndex={fase === "fim" ? 0 : -1}>Entrar <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link to={rotas.cadastro} className="inicio-botao inicio-botao--fantasma" tabIndex={fase === "fim" ? 0 : -1}>Criar conta</Link>
          </div>
        </div>

        <span className={`inicio-rolar ${fase === "inicio" ? "inicio-rolar--visivel" : ""}`} aria-hidden="true">Role para desmontar <ChevronDown size={14} /></span>
        <div className="inicio-progresso" aria-hidden="true"><i style={{ transform: `scaleX(${progresso})` }} /></div>
        <p className="inicio-credito">Modelo 3D: Car Concept por Eric Chadwick (Darmstadt Graphics Group), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>
      </section>
    </div>
  </div>;
}
