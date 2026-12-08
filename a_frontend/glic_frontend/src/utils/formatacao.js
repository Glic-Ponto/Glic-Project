// Formatação compartilhada pelas Views e ViewModels.
export const moeda = valor => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(valor) || 0);
