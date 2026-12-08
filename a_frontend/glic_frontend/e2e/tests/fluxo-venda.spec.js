import { test, expect } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LoginPage } from "../pages/LoginPage.js";
import { VendasPage } from "../pages/VendasPage.js";
import { NovaVendaPage } from "../pages/NovaVendaPage.js";

/**
 * Fluxo principal do sistema: login → tela de vendas → registro de uma nova venda → comprovante.
 * Usa o gestor e os produtos criados pelo DataInitializer do backend (banco H2 em memória).
 */
const PASTA_PRINTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../evidencias/prints");
const GESTOR = { nome: "Cláudio Gestor", email: "gestor@glic.local", senha: "Glic123!" };
const PRODUTO = { busca: "câmera", nome: "Câmera de ré", preco: "R$ 220,00" };

/** Print numerado da etapa: salvo em evidencias/prints e anexado ao relatório. */
async function registrarPrint(page, testInfo, nome) {
  const arquivo = path.join(PASTA_PRINTS, `${nome}.png`);
  await page.screenshot({ path: arquivo });
  await testInfo.attach(nome, { path: arquivo, contentType: "image/png" });
}

test("Fluxo de venda: login, tela de vendas, nova venda e comprovante", async ({ page }, testInfo) => {
  const login = new LoginPage(page);
  const vendas = new VendasPage(page);
  const novaVenda = new NovaVendaPage(page);
  let registrosAntes;
  let numeroPedido;

  await test.step("1. Login do gestor", async () => {
    await login.abrir();
    await login.entrarComo(GESTOR);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("button", { name: `Menu da conta de ${GESTOR.nome}` })).toBeVisible();
    await registrarPrint(page, testInfo, "01-login-dashboard");
  });

  await test.step("2. Acesso à tela de vendas", async () => {
    await vendas.abrirPeloMenu();
    registrosAntes = await vendas.totalRegistros();
    await registrarPrint(page, testInfo, "02-tela-de-vendas");
  });

  await test.step("3. Montagem da nova venda", async () => {
    await vendas.novaVenda.click();
    await expect(page).toHaveURL(/\/nova-venda$/);
    await expect(novaVenda.titulo).toBeVisible();
    await novaVenda.pesquisarProduto(PRODUTO.busca);
    await novaVenda.adicionarProduto(PRODUTO.nome);
    await expect(novaVenda.resumo).toContainText(PRODUTO.preco);
    await registrarPrint(page, testInfo, "03-nova-venda-itens");
  });

  await test.step("4. Pagamento e registro da venda", async () => {
    await novaVenda.irParaPagamento.click();
    await expect(page.getByRole("heading", { name: "Pagamento", level: 2 })).toBeVisible();
    await novaVenda.escolherPagamento("Pix");
    await novaVenda.confirmarRecebimento();
    await registrarPrint(page, testInfo, "04-pagamento");
    await novaVenda.finalizar.click();
    await expect(novaVenda.conclusao).toBeVisible();
    await expect(page.getByText("Pagamento realizado", { exact: true })).toBeVisible();
    numeroPedido = await novaVenda.numeroDoPedido();
    expect(numeroPedido).toMatch(/^#\d+$/);
    await registrarPrint(page, testInfo, "05-venda-concluida");
  });

  await test.step("5. Visualização do comprovante", async () => {
    await novaVenda.abrirComprovante();
    await expect(novaVenda.comprovante).toContainText(`Pedido ${numeroPedido}`);
    await expect(novaVenda.comprovante).toContainText(PRODUTO.nome);
    await expect(novaVenda.comprovante).toContainText(PRODUTO.preco);
    await expect(novaVenda.comprovante).toContainText(GESTOR.nome);
    await registrarPrint(page, testInfo, "06-comprovante");
  });

  await test.step("6. Venda registrada na listagem", async () => {
    await novaVenda.comprovante.getByRole("button", { name: "Fechar" }).first().click();
    await vendas.abrirPeloMenu();
    expect(await vendas.totalRegistros()).toBe(registrosAntes + 1);
    await expect(vendas.linhaDoPedido(numeroPedido)).toContainText("Pagamento realizado");
    await registrarPrint(page, testInfo, "07-venda-na-listagem");
  });
});
