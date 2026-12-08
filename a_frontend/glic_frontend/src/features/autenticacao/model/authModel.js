import { api, dados } from "../../../api/api";

// Mensagens próprias da tela para os casos mais comuns; nos demais vale a mensagem do servidor.
function traduzir(erro, mensagens) {
  if (erro.status && mensagens[erro.status]) erro.message = mensagens[erro.status];
  return erro;
}

export async function autenticar(email, senha) {
  try {
    return await dados(api.post("/usuarios/login", { email: email.trim(), senha }));
  } catch (erro) {
    throw traduzir(erro, {
      401: "E-mail ou senha incorretos. Confira os dados e tente novamente.",
      403: "Esta conta está inativa e não pode ser acessada."
    });
  }
}

export async function registrarUsuario({ nome, email, senha }) {
  try {
    return await dados(api.post("/usuarios/cadastro", { nome: nome.trim(), email: email.trim(), senha }));
  } catch (erro) {
    throw traduzir(erro, { 409: "Já existe um usuário com este e-mail." });
  }
}

export async function atualizarUsuario(id, alteracoes) {
  try {
    return await dados(api.put(`/usuarios/${id}`, alteracoes));
  } catch (erro) {
    throw traduzir(erro, { 404: "Usuário não encontrado.", 409: "Já existe um usuário com este e-mail." });
  }
}

export async function atualizarSenha(id, senhaAtual, senhaNova) {
  try {
    await api.put(`/usuarios/${id}/senha`, { senhaAtual, senhaNova });
    return true;
  } catch (erro) {
    throw traduzir(erro, { 401: "A senha atual está incorreta.", 404: "Usuário não encontrado." });
  }
}
