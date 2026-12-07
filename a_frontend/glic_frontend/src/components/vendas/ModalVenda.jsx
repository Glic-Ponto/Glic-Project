import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import "./VendasUi.css";

const FOCAVEIS = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Modal do fluxo de vendas (dialog nativo, foco preso, Esc e clique fora fecham).
 * Sem `titulo`, o conteúdo traz o próprio cabeçalho e deve ter um elemento com id `rotuloId`.
 */
export default function ModalVenda({ titulo, descricao, rotuloId = "vd-modal-titulo", largura = 480, onFechar, children, classe = "" }) {
  const ref = useRef(null);
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

  useEffect(() => {
    const anterior = document.activeElement;
    const dialogo = ref.current;
    if (!dialogo.open) dialogo.showModal();
    const teclado = evento => {
      if (evento.key !== "Tab") return;
      const itens = [...dialogo.querySelectorAll(FOCAVEIS)].filter(el => el.offsetParent !== null);
      if (!itens.length) return;
      const primeiro = itens[0], ultimo = itens[itens.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
    };
    dialogo.addEventListener("keydown", teclado);
    (dialogo.querySelector("[data-autofoco]") || dialogo.querySelector("input, select, textarea") || dialogo.querySelector(FOCAVEIS))?.focus();
    return () => {
      dialogo.removeEventListener("keydown", teclado);
      if (dialogo.open) dialogo.close();
      if (anterior && document.contains(anterior)) anterior.focus();
    };
  }, []);

  function cliqueFora(evento) {
    if (evento.target !== evento.currentTarget) return;
    const r = evento.currentTarget.getBoundingClientRect();
    if (evento.clientX < r.left || evento.clientX > r.right || evento.clientY < r.top || evento.clientY > r.bottom) fechar.current();
  }

  return <dialog ref={ref} className={"vd vd-modal " + classe} style={{ "--vd-modal-largura": largura + "px" }} aria-labelledby={rotuloId} onCancel={e => { e.preventDefault(); fechar.current(); }} onClick={cliqueFora}>
    {titulo ? <div className="vd-modal__conteudo">
      <div className="vd-modal__topo">
        <div><h2 id={rotuloId}>{titulo}</h2>{descricao && <p>{descricao}</p>}</div>
        <button type="button" className="vd-icone-botao" aria-label="Fechar" onClick={() => fechar.current()}><X size={20} aria-hidden="true" /></button>
      </div>
      {children}
    </div> : children}
  </dialog>;
}
