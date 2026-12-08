import { requisicao } from "./api";

export const listarUsuarios = () => requisicao("/usuarios");
export const obterUsuario = (id) => requisicao(`/usuarios/${encodeURIComponent(id)}`);
export const cadastrarUsuario = (dados) => requisicao("/usuarios/administrativo", { method: "POST", body: JSON.stringify(dados) });
export const atualizarUsuarioAdministrativo = (id, dados) => requisicao(`/usuarios/${encodeURIComponent(id)}/administrativo`, { method: "PUT", body: JSON.stringify(dados) });
