import axios from "axios";

// Cliente HTTP único da aplicação. A URL do backend vem de VITE_API_URL (arquivo .env) ou usa o padrão local.
export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, ""),
  timeout: 15000,
  headers: { "Content-Type": "application/json" }
});

// Mensagem enviada pelo backend: erros por campo ({ errors: [{ defaultMessage }] }),
// { message } dos tratadores de erro ou { detail } do padrão do Spring.
function mensagemDoServidor(corpo) {
  if (!corpo || typeof corpo !== "object") return "";
  const campos = corpo.errors || corpo.fieldErrors;
  const porCampo = Array.isArray(campos) ? campos.map(item => item?.defaultMessage || item?.message).filter(Boolean).join(" ") : "";
  return porCampo || corpo.mensagem || corpo.message || corpo.detail || "";
}

// Converte qualquer falha em um Error com mensagem pronta para a tela e o status HTTP (quando houver).
api.interceptors.response.use(
  resposta => resposta,
  falha => {
    const status = falha.response?.status ?? null;
    const mensagemServidor = mensagemDoServidor(falha.response?.data);
    let mensagem;
    if (mensagemServidor) mensagem = mensagemServidor;
    else if (!falha.response) mensagem = "Não foi possível conectar ao servidor. Verifique se o backend está em execução e tente novamente.";
    else if (status >= 500) mensagem = "O servidor encontrou um erro. Tente novamente em instantes.";
    else mensagem = "Não foi possível concluir a operação (HTTP " + status + ").";
    const erro = new Error(mensagem);
    erro.status = status;
    erro.semConexao = !falha.response;
    erro.campos = falha.response?.data?.errors;
    return Promise.reject(erro);
  }
);

/** Atalho: faz a requisição e devolve só o corpo da resposta. */
export const dados = promessa => promessa.then(resposta => resposta.data);
