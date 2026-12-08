import { api, dados } from "../../../api/api";

export async function listarUsuarios() {
  return (await dados(api.get("/usuarios"))) || [];
}
