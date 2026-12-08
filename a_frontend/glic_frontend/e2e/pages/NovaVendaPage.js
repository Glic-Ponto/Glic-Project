import { expect } from "@playwright/test";

/** Tela "Nova venda": itens e serviços → pagamento → conclusão (com o comprovante). */
export class NovaVendaPage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole("heading", { name: "Nova venda", level: 2 });
    this.busca = page.getByPlaceholder("Buscar por nome, código ou categoria");
    this.resumo = page.locator("section, aside").filter({ has: page.getByRole("heading", { name: "Resumo da venda" }) }).last();
    this.irParaPagamento = page.getByRole("button", { name: "Ir para pagamento" });
    this.finalizar = page.getByRole("button", { name: "Finalizar venda" });
    this.conclusao = page.getByRole("heading", { name: "Venda concluída!" });
    this.comprovante = page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: "Comprovante de venda" }) });
  }

  async pesquisarProduto(termo) {
    await this.busca.fill(termo);
  }

  async adicionarProduto(nome) {
    await this.page.getByRole("button", { name: `Adicionar ${nome} à venda` }).click();
    await expect(this.resumo).toContainText(nome);
  }

  /** Escolhe a forma de pagamento pelo cartão visível (Pix, Crédito, Débito ou Dinheiro). */
  async escolherPagamento(forma) {
    await this.page.locator("label").filter({ hasText: new RegExp(`^${forma}`) }).first().click();
  }

  async confirmarRecebimento() {
    await this.page.getByRole("checkbox", { name: /Confirmei/ }).check();
  }

  /** Número do pedido exibido na conclusão (ex.: "#0008"). */
  async numeroDoPedido() {
    const rotulo = this.page.locator(".nv-conclusao__rotulo").filter({ hasText: /^Pedido/ });
    return (await rotulo.textContent()).replace("Pedido", "").trim();
  }

  async abrirComprovante() {
    await this.page.getByRole("button", { name: "Visualizar comprovante" }).click();
    await expect(this.comprovante).toBeVisible();
  }
}
