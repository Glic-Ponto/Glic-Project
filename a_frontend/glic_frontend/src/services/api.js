const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");

export async function requisicao(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      headers: { "Content-Type": "application/json", ...opcoes.headers }
    });
  } catch {
    throw new Error("Não foi possível conectar à API. Verifique se o servidor está ativo e tente novamente.");
  }
  if (!resposta.ok) {
    let detalhe;
    try { detalhe = await resposta.json(); } catch { detalhe = null; }
    const campos = detalhe?.errors || detalhe?.fieldErrors;
    const mensagemCampo = Array.isArray(campos) ? campos.map(item => item.defaultMessage || item.message).filter(Boolean).join(" ") : "";
    const erro = new Error(mensagemCampo || detalhe?.detail || detalhe?.message || `A operação falhou (HTTP ${resposta.status}).`);
    erro.status = resposta.status;
    erro.campos = campos;
    throw erro;
  }
  if (resposta.status === 204 || resposta.headers.get("content-length") === "0") return null;
  return resposta.json();
}
