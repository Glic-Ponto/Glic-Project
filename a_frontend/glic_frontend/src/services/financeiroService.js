import { api, dados } from "./api";

export async function listarReceitas() {
  return (await dados(api.get("/financeiro/receitas"))) || [];
}

export async function listarDespesas() {
  return (await dados(api.get("/financeiro/despesas"))) || [];
}
