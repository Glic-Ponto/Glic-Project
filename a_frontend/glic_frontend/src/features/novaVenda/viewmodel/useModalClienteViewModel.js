import { useState } from "react";

export const mascaraTelefone = valor => {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d ? "(" + d : "";
  if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
  if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
  return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
};
export const anoAtual = new Date().getFullYear();

export function useModalClienteViewModel({ cliente, veiculo, onFechar, onSalvar }) {
  const [dados, setDados] = useState({ tipo: "", ...cliente, ...veiculo });
  const [tentou, setTentou] = useState(false);
  const campo = chave => evento => setDados(atual => ({ ...atual, [chave]: evento.target.value }));
  const telefoneValido = !dados.telefone || dados.telefone.replace(/\D/g, "").length >= 10;
  const anoValido = !dados.ano || (/^\d{4}$/.test(dados.ano) && Number(dados.ano) >= 1950 && Number(dados.ano) <= anoAtual + 1);
  const placaValida = !dados.placa || /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/.test(dados.placa);

  function enviar(evento) {
    evento.preventDefault();
    setTentou(true);
    if (!telefoneValido || !anoValido || !placaValida) return;
    onSalvar({
      cliente: { nome: dados.nome.trim(), telefone: dados.telefone.trim() },
      veiculo: { modelo: dados.modelo.trim(), tipo: dados.tipo.trim(), ano: dados.ano.trim(), cor: dados.cor.trim(), placa: dados.placa.replace("-", "").trim() }
    });
  }

  return { dados, setDados, tentou, campo, telefoneValido, anoValido, placaValida, enviar };
}
