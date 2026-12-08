import { api, dados } from "../../../api/api";

export async function listarUsuarios() {
  return (await dados(api.get("/usuarios"))) || [];
}

function corpo({ nome, email, perfil, ativo, senha }) {
  return { nome: nome.trim(), email: email.trim(), perfil, ativo, senha: senha || null };
}

/** Cadastro feito por gerente/administrador, com perfil e status escolhidos. */
export async function criarUsuario(usuario) {
  return dados(api.post("/usuarios", corpo(usuario)));
}

/** Edição pela gestão: nome, e-mail, perfil, status e, se informada, nova senha. */
export async function editarUsuario(id, usuario) {
  return dados(api.put(`/usuarios/${id}/gestao`, corpo(usuario)));
}
