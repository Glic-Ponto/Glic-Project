import { useEffect, useState } from "react";

/**
 * Retorna de 0 a 1 o quanto o usuário já rolou dentro do elemento referenciado.
 * 0 = topo do elemento chegou ao topo da tela; 1 = fim do elemento chegou ao fim da tela.
 */
export default function useProgressoRolagem(ref) {
  const [progresso, setProgresso] = useState(0);

  useEffect(() => {
    let quadro = 0;

    function medir() {
      quadro = 0;
      const elemento = ref.current;
      if (!elemento) return;
      const { top, height } = elemento.getBoundingClientRect();
      const percurso = height - window.innerHeight;
      const valor = percurso > 0 ? Math.min(1, Math.max(0, -top / percurso)) : 0;
      setProgresso((atual) => (Math.abs(atual - valor) > 0.0005 ? valor : atual));
    }

    function agendar() {
      if (!quadro) quadro = requestAnimationFrame(medir);
    }

    medir();
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar);
    return () => {
      window.removeEventListener("scroll", agendar);
      window.removeEventListener("resize", agendar);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, [ref]);

  return progresso;
}
