import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Lista suspensa do protótipo da Nova venda (padrão ARIA "select-only combobox").
 * opcoes: [{ valor, rotulo, detalhe?, desabilitado? }]
 */
export default function SelectLista({ id, rotuloId, valor, opcoes, placeholder, onChange, desabilitado = false, rodape, descricaoId, invalido = false }) {
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const [paraCima, setParaCima] = useState(false);
  const raiz = useRef(null);
  const lista = useRef(null);
  const listaId = useId();
  const selecionada = opcoes.find(o => o.valor === valor);
  const habilitadas = opcoes.map((o, i) => (o.desabilitado ? -1 : i)).filter(i => i >= 0);

  useEffect(() => {
    if (!aberto) return undefined;
    const fechar = evento => { if (!raiz.current?.contains(evento.target)) setAberto(false); };
    document.addEventListener("pointerdown", fechar);
    return () => document.removeEventListener("pointerdown", fechar);
  }, [aberto]);

  useEffect(() => {
    if (aberto && ativo >= 0) lista.current?.querySelector(`[data-indice="${ativo}"]`)?.scrollIntoView({ block: "nearest" });
  }, [aberto, ativo]);

  function abrir() {
    if (desabilitado) return;
    const caixa = raiz.current?.getBoundingClientRect();
    // Abre para cima quando a lista não cabe abaixo (como nas parcelas do protótipo).
    const alturaEstimada = Math.min(360, Math.max(1, opcoes.length) * 30) + (rodape ? 32 : 0) + 16;
    const abaixo = caixa ? window.innerHeight - caixa.bottom : Infinity;
    setParaCima(Boolean(caixa) && abaixo < alturaEstimada && caixa.top > abaixo);
    const atual = opcoes.findIndex(o => o.valor === valor && !o.desabilitado);
    setAtivo(atual >= 0 ? atual : habilitadas[0] ?? -1);
    setAberto(true);
  }
  function escolher(indice) {
    const opcao = opcoes[indice];
    if (!opcao || opcao.desabilitado) return;
    onChange(opcao.valor);
    setAberto(false);
  }
  function mover(passo) {
    if (!habilitadas.length) return;
    const posicao = habilitadas.indexOf(ativo);
    const proxima = posicao === -1 ? 0 : Math.min(habilitadas.length - 1, Math.max(0, posicao + passo));
    setAtivo(habilitadas[proxima]);
  }
  function teclado(evento) {
    if (desabilitado) return;
    const teclas = { ArrowDown: 1, ArrowUp: -1 };
    if (!aberto) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(evento.key)) { evento.preventDefault(); abrir(); }
      return;
    }
    if (evento.key in teclas) { evento.preventDefault(); mover(teclas[evento.key]); }
    else if (evento.key === "Home") { evento.preventDefault(); setAtivo(habilitadas[0] ?? -1); }
    else if (evento.key === "End") { evento.preventDefault(); setAtivo(habilitadas.at(-1) ?? -1); }
    else if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); escolher(ativo); }
    else if (evento.key === "Escape") { evento.preventDefault(); setAberto(false); }
    else if (evento.key === "Tab") setAberto(false);
  }

  return <div className={"nv-select" + (aberto ? " nv-select--aberto" : "") + (paraCima ? " nv-select--cima" : "")} ref={raiz}>
    <button
      id={id}
      type="button"
      role="combobox"
      className="nv-campo nv-select__gatilho"
      aria-labelledby={rotuloId + " " + id}
      aria-describedby={descricaoId}
      aria-haspopup="listbox"
      aria-expanded={aberto}
      aria-controls={listaId}
      aria-activedescendant={aberto && ativo >= 0 ? listaId + "-" + ativo : undefined}
      aria-invalid={invalido || undefined}
      disabled={desabilitado}
      onClick={() => (aberto ? setAberto(false) : abrir())}
      onKeyDown={teclado}
    >
      <span className={selecionada ? "nv-select__valor" : "nv-select__placeholder"}>{selecionada ? selecionada.resumo || selecionada.rotulo : placeholder}</span>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
    {aberto && <div className="nv-select__painel">
      <ul id={listaId} role="listbox" ref={lista} aria-labelledby={rotuloId} tabIndex={-1}>
        {opcoes.map((opcao, indice) => <li
          key={opcao.valor}
          id={listaId + "-" + indice}
          data-indice={indice}
          role="option"
          aria-selected={opcao.valor === valor}
          aria-disabled={opcao.desabilitado || undefined}
          className={"nv-select__opcao" + (indice === ativo ? " nv-select__opcao--ativa" : "")}
          onPointerMove={() => !opcao.desabilitado && setAtivo(indice)}
          onClick={() => escolher(indice)}
        >
          <span>{opcao.rotulo}</span>{opcao.detalhe && <small>{opcao.detalhe}</small>}
        </li>)}
        {!opcoes.length && <li className="nv-select__vazio" role="presentation">Nenhuma opção disponível.</li>}
      </ul>
      {rodape && <p className="nv-select__rodape">{rodape}</p>}
    </div>}
  </div>;
}
