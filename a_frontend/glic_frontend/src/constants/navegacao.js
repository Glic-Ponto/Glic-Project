import { rotas } from "./rotas";

/**
 * Trilha (breadcrumb) do cabeçalho de cada tela interna.
 * O último item é a tela atual; itens com "to" viram link.
 */
export const trilhas = {
  [rotas.dashboard]: [{ rotulo: "Visão geral" }, { rotulo: "Dashboard" }],
  [rotas.vendas]: [{ rotulo: "Comercial" }, { rotulo: "Vendas" }],
  [rotas.novaVenda]: [{ rotulo: "Comercial" }, { rotulo: "Vendas", to: rotas.vendas }, { rotulo: "Nova venda" }],
  [rotas.estoque]: [{ rotulo: "Operacional" }, { rotulo: "Estoque" }],
  [rotas.usuarios]: [{ rotulo: "Administração" }, { rotulo: "Usuários" }],
  [rotas.perfil]: [{ rotulo: "Conta" }, { rotulo: "Meu perfil" }]
};
