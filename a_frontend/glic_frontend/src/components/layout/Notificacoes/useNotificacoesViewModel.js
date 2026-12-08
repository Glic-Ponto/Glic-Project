import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { rotas } from "../../../constants/rotas";
import { EVENTO_VENDAS_ALTERADAS, listarVendasAguardandoPagamento } from "../../../features/vendas/model/vendasModel";

/** ViewModel do sino do cabeçalho: vendas aguardando pagamento, abertura do painel e navegação. */
export function useNotificacoesViewModel() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [pendentes, setPendentes] = useState([]);
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    let ativo = true;
    const atualizar = () => listarVendasAguardandoPagamento().then(lista => { if (ativo) setPendentes(lista); }).catch(() => { if (ativo) setPendentes([]); });
    atualizar();
    window.addEventListener(EVENTO_VENDAS_ALTERADAS, atualizar);
    return () => { ativo = false; window.removeEventListener(EVENTO_VENDAS_ALTERADAS, atualizar); };
  }, [pathname]);

  useEffect(() => {
    if (!aberto) return undefined;
    function fechar(evento) {
      if (evento.key === "Escape") setAberto(false);
      if (evento.type === "pointerdown" && ref.current && !ref.current.contains(evento.target)) setAberto(false);
    }
    document.addEventListener("keydown", fechar);
    document.addEventListener("pointerdown", fechar);
    return () => { document.removeEventListener("keydown", fechar); document.removeEventListener("pointerdown", fechar); };
  }, [aberto]);

  const alternar = () => setAberto(valor => !valor);

  // Abre Vendas já filtrada pelo pedido escolhido (ou por todas as pendentes).
  function abrirVendas(venda) {
    setAberto(false);
    navigate(rotas.vendas, { state: { contextoVendas: { status: "aguardando_pagamento", busca: venda ? venda.numero : "" } } });
  }

  return { ref, pendentes, aberto, alternar, abrirVendas };
}
