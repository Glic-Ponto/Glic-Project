import { useState } from "react";
import { registrarPagamento } from "../model/vendasModel";

/** ViewModel do modal "Registrar pagamento": confirma o recebimento de uma venda pendente. */
export function useRegistrarPagamentoViewModel({ venda, usuario, onConcluir }) {
  const pagamento = typeof venda.pagamento === "object" && venda.pagamento ? venda.pagamento : {};
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function confirmar(evento) {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro("");
    try {
      onConcluir(await registrarPagamento(venda.id, usuario));
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  return { pagamento, erro, enviando, confirmar };
}
