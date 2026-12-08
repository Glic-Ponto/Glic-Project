import assert from "node:assert/strict";
import { createServer } from "vite";

// Valida o adaptador real com respostas de teste; não altera o banco.
const servidor = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const fetchOriginal = globalThis.fetch;
const produto = { id: 7, nome: "Película teste", categoria: "Películas", marca: "Teste",
  quantidade: 3, preco: 24.56, minimo: 0, unidade: "un." };
const usuario = { id: 2, nome: "Vendedor teste", perfil: "FUNCIONARIO" };
let pedidoRecebido;
let confirmacaoRecebida;
const vendaDto = {
  id: 101, status: "finalizada", data: "2026-12-07T10:30:00", usuarioId: 2,
  usuarioNome: usuario.nome, clienteNome: "Cliente teste", clienteTelefone: "11999990000",
  veiculoModelo: "Onix", veiculoTipo: "Carro", veiculoPlaca: "ABC1D23",
  desconto: 1, valorTotal: 23.56, formaPagamento: "PIX", pagamentoConfirmado: true,
  parcelas: 1, itens: [{ id: 501, tipo: "produto", produtoId: 7, nome: produto.nome,
    categoria: produto.categoria, quantidade: 1, precoUnitario: 24.56, subtotal: 24.56 }]
};
try {
  globalThis.fetch = async (url, opcoes = {}) => {
    const caminho = new URL(url).pathname;
    if (caminho === "/produtos") return Response.json([produto]);
    if (caminho === "/vendas" && opcoes.method === "POST") {
      pedidoRecebido = JSON.parse(opcoes.body);
      return Response.json(vendaDto, { status: 201 });
    }
    if (caminho === "/vendas/101/pagamento" && opcoes.method === "POST") {
      confirmacaoRecebida = JSON.parse(opcoes.body);
      return Response.json({ ...vendaDto, dataPagamento: "2026-12-07T11:00:00" });
    }
    if (caminho === "/vendas") return Response.json([vendaDto]);
    if (caminho === "/vendas/101") return Response.json(vendaDto);
    return Response.json({ detail: "Não encontrado" }, { status: 404 });
  };

  const vendas = await servidor.ssrLoadModule("/src/services/vendasService.js");
  const registrado = await vendas.registrarVenda({
    operacaoId: "TESTE-ADAPTADOR-VENDA", cliente: { nome: "Cliente teste", telefone: "11999990000" },
    veiculo: { modelo: "Onix", tipo: "Carro", placa: "ABC1D23" },
    itens: [{ tipo: "produto", produtoId: 7, nome: produto.nome, quantidade: 1, preco: 24.56 }],
    desconto: 1, observacao: "", pagamento: { forma: "PIX", confirmado: true, parcelas: 1 }
  }, usuario);
  assert.equal(pedidoRecebido.usuarioId, "2");
  assert.equal(pedidoRecebido.status, "finalizada");
  assert.equal(pedidoRecebido.itens[0].produtoId, "7");
  assert.equal(pedidoRecebido.clienteTelefone, "11999990000");
  assert.equal(registrado.id, "V-0101");
  assert.equal(registrado.total, 23.56);
  assert.equal(registrado.veiculo.placa, "ABC1D23");

  const lista = await vendas.listarVendas();
  assert.equal(lista.servidorDisponivel, true);
  assert.equal(lista.vendas[0].itens[0].nome, produto.nome);
  assert.equal((await vendas.obterVenda("V-0101")).usuarioNome, usuario.nome);
  const confirmada = await vendas.registrarPagamento("V-0101", usuario);
  assert.equal(confirmacaoRecebida.usuarioId, "2");
  assert.equal(confirmada.id, "V-0101");
  assert.equal(confirmada.pagamento.confirmado, true);

  globalThis.fetch = async () => { throw new Error("API indisponível"); };
  const falha = await vendas.listarVendas();
  assert.equal(falha.servidorDisponivel, false);
  assert.deepEqual(falha.vendas, []);
  console.log("Adaptador de vendas: cadastro, listagem, detalhe, confirmação e falha de rede aprovados.");
} finally {
  globalThis.fetch = fetchOriginal;
  await servidor.close();
}
