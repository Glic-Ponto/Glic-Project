// Fluxo de vendas: catálogo de serviços, formas de pagamento e status.
// Valores de serviço são ilustrativos (a tela informa isso no rodapé da Nova venda).

export const servicosInstalacao = [
  {
    valor: "insulfilm",
    rotulo: "Insulfilm",
    descricao: "Películas e proteção",
    nome: "Instalação de insulfilm",
    areas: ["Vidros laterais + traseiro", "Somente vidros laterais", "Para-brisa", "Todos os vidros"]
  },
  {
    valor: "multimidia",
    rotulo: "Multimídia",
    descricao: "Áudio e conectividade",
    nome: "Instalação de multimídia",
    areas: ["Central no painel", "Central + câmera de ré", "Som completo"]
  },
  {
    valor: "acessorios",
    rotulo: "Acessórios",
    descricao: "Conforto e segurança",
    nome: "Instalação de acessórios",
    areas: ["Sensor de estacionamento", "Câmera de ré", "Alarme e travas", "Outros acessórios"]
  }
];

// Preço da instalação por tipo de veículo (R$).
export const tiposVeiculo = [
  { valor: "Hatch / Sedan", precos: { insulfilm: 120, multimidia: 150, acessorios: 80 } },
  { valor: "SUV / Picape", precos: { insulfilm: 150, multimidia: 170, acessorios: 100 } },
  { valor: "Utilitário", precos: { insulfilm: 180, multimidia: 190, acessorios: 120 } }
];

export const precoServico = (servico, tipoVeiculo) => tiposVeiculo.find(t => t.valor === tipoVeiculo)?.precos?.[servico] ?? null;

// No crédito: 1x a 6x sem juros; 7x a 12x com juros (taxa em pages/NovaVenda/pagamento.js).
export const formasPagamento = [
  { valor: "PIX", rotulo: "Pix", descricao: "Na hora" },
  { valor: "CREDITO", rotulo: "Crédito", descricao: "Até 12x" },
  { valor: "DEBITO", rotulo: "Débito", descricao: "À vista" },
  { valor: "DINHEIRO", rotulo: "Dinheiro", descricao: "Com troco" }
];
export const maximoParcelas = 12;
export const maximoSemJuros = 6;

export const statusVenda = venda => venda?.status || "finalizada";
export const rotulosStatus = {
  finalizada: "Finalizada",
  orcamento: "Aguardando aprovação"
};
export const rotuloStatus = venda => rotulosStatus[statusVenda(venda)] || "Não informado";

// Converte o código gravado no backend ("PIX", "CARTAO", "CREDITO 8X"...) em texto legível.
export function rotuloPagamento(codigo) {
  const texto = typeof codigo === "string" ? codigo.trim().toUpperCase() : "";
  if (!texto) return "Não informado";
  const credito = texto.match(/^CREDITO\s+(\d{1,2})X$/);
  if (credito) return "Crédito " + Number(credito[1]) + "x";
  const conhecidos = { PIX: "Pix", DEBITO: "Débito", CREDITO: "Crédito", DINHEIRO: "Dinheiro", CARTAO: "Cartão", CREDIARIO: "Crediário" };
  return conhecidos[texto] || texto.charAt(0) + texto.slice(1).toLowerCase();
}
