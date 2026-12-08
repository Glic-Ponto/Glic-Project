import { expect } from "@playwright/test";

/** Tela "Visualizar vendas" (listagem de vendas, orçamentos e comprovantes). */
export class VendasPage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole("heading", { name: "Visualizar vendas" });
    this.contagem = page.locator(".vendas__contagem");
    this.novaVenda = page.getByRole("main").getByRole("link", { name: "Nova venda" });
  }

  /** Entra na tela pelo menu lateral, como o usuário faria. */
  async abrirPeloMenu() {
    await this.page.getByRole("navigation", { name: "Menu principal" }).getByRole("link", { name: /^Vendas/ }).click();
    await expect(this.page).toHaveURL(/\/vendas$/);
    await expect(this.titulo).toBeVisible();
  }

  /** Quantidade de registros exibida acima da tabela (ex.: "7 registros"). */
  async totalRegistros() {
    await expect(this.contagem).toHaveText(/^\d+ registros?/);
    return Number((await this.contagem.textContent()).match(/\d+/)[0]);
  }

  linhaDoPedido(numero) {
    return this.page.getByRole("row").filter({ hasText: numero });
  }
}
