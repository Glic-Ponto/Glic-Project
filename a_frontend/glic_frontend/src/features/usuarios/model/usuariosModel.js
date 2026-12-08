import { api, dados } from "../../../api/api";

export async function listarUsuarios() {
  return (await dados(api.get("/usuarios"))) || [];
}

export async function obterUsuario(id) {
  return dados(api.get(`/usuarios/${encodeURIComponent(id)}`));
}

function dadosGestao({ nome, email, perfil, ativo }) {
  return { nome: nome.trim(), email: email.trim(), perfil, ativo: ativo !== false };
}

/** Cadastro feito por gerente/administrador, com perfil e status escolhidos. */
export async function criarUsuario(usuario) {
  const { nome, email, perfil, ativo } = dadosGestao(usuario);
  const criado = await dados(api.post("/usuarios/administrativo", { nome, email, perfil, senha: usuario.senha }));
  // A API cria a conta ativa; se a gestão escolheu "Inativo", o status é aplicado em seguida.
  if (!ativo) return editarUsuario(criado.id, { nome, email, perfil, ativo });
  return criado;
}

/** Edição pela gestão: nome, e-mail, perfil e status. A senha só é trocada pelo próprio usuário, no Perfil. */
export async function editarUsuario(id, usuario) {
  return dados(api.put(`/usuarios/${encodeURIComponent(id)}/administrativo`, dadosGestao(usuario)));
}
