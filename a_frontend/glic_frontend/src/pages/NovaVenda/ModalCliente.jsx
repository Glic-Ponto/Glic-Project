import { useState } from "react";
import ModalVenda from "../../components/vendas/ModalVenda";

const mascaraTelefone = valor => {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d ? "(" + d : "";
  if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
  if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
  return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
};
const anoAtual = new Date().getFullYear();

export default function ModalCliente({ cliente, veiculo, onFechar, onSalvar }) {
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

  return <ModalVenda titulo="Cliente e veículo" descricao="Os dados aparecem no comprovante. Todos os campos são opcionais." largura={560} onFechar={onFechar}>
    <form className="vd-modal__grade" onSubmit={enviar} noValidate>
      <p className="vd-modal__secao">Cliente</p>
      <label className="vd-campo vd-campo--largo"><span>Nome</span><input className="vd-entrada" maxLength={80} autoComplete="off" value={dados.nome} placeholder="Nome do cliente" onChange={campo("nome")} /></label>
      <label className="vd-campo vd-campo--largo"><span>Telefone</span><input className="vd-entrada" inputMode="tel" autoComplete="off" value={dados.telefone} placeholder="(11) 99999-9999" aria-invalid={tentou && !telefoneValido || undefined} onChange={e => setDados(a => ({ ...a, telefone: mascaraTelefone(e.target.value) }))} />
        {tentou && !telefoneValido && <span className="vd-erro-campo">Informe o telefone com DDD.</span>}</label>
      <p className="vd-modal__secao">Veículo</p>
      <label className="vd-campo"><span>Modelo</span><input className="vd-entrada" maxLength={80} autoComplete="off" value={dados.modelo} placeholder="Ex.: Volkswagen Polo" onChange={campo("modelo")} /></label>
      <label className="vd-campo"><span>Tipo de veículo</span><input className="vd-entrada" maxLength={40} autoComplete="off" value={dados.tipo} placeholder="Ex.: SUV" onChange={campo("tipo")} /></label>
      <label className="vd-campo"><span>Ano</span><input className="vd-entrada" inputMode="numeric" maxLength={4} value={dados.ano} placeholder={String(anoAtual)} aria-invalid={tentou && !anoValido || undefined} onChange={e => setDados(a => ({ ...a, ano: e.target.value.replace(/\D/g, "") }))} />
        {tentou && !anoValido && <span className="vd-erro-campo">Ano inválido.</span>}</label>
      <label className="vd-campo"><span>Cor</span><input className="vd-entrada" maxLength={30} value={dados.cor} placeholder="Ex.: Prata" onChange={campo("cor")} /></label>
      <label className="vd-campo vd-campo--largo"><span>Placa</span><input className="vd-entrada" maxLength={8} value={dados.placa} placeholder="ABC1D23" aria-invalid={tentou && !placaValida || undefined} onChange={e => setDados(a => ({ ...a, placa: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") }))} />
        {tentou && !placaValida && <span className="vd-erro-campo">Use o formato ABC1D23 ou ABC-1234.</span>}</label>
      <div className="vd-modal__acoes vd-campo--largo">
        <button type="button" className="vd-botao vd-botao--contorno" onClick={onFechar}>Cancelar</button>
        <button type="submit" className="vd-botao vd-botao--escuro">Salvar dados</button>
      </div>
    </form>
  </ModalVenda>;
}
