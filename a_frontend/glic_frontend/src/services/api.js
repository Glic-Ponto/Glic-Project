import axios from "axios";

// Cliente HTTP único da aplicação. A URL do backend vem de VITE_API_URL (arquivo .env) ou usa o padrão local.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080",
  timeout: 15000,
  headers: { "Content-Type": "application/json" }
});

// Converte qualquer falha em um Error com mensagem pronta para a tela e o status HTTP (quando houver).
api.interceptors.response.use(
  resposta => resposta,
  falha => {
    const status = falha.response?.status ?? null;
    const mensagemServidor = falha.response?.data?.mensagem;
    let mensagem;
    if (mensagemServidor) mensagem = mensagemServidor;
    else if (!falha.response) mensagem = "Não foi possível conectar ao servidor. Verifique se o backend está em execução e tente novamente.";
    else if (status >= 500) mensagem = "O servidor encontrou um erro. Tente novamente em instantes.";
    else mensagem = "Não foi possível concluir a operação (HTTP " + status + ").";
    const erro = new Error(mensagem);
    erro.status = status;
    erro.semConexao = !falha.response;
    return Promise.reject(erro);
  }
);

/** Atalho: faz a requisição e devolve só o corpo da resposta. */
export const dados = promessa => promessa.then(resposta => resposta.data);
