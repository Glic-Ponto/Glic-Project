import { expect } from "@playwright/test";

/** Tela de login. */
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.email = page.getByRole("textbox", { name: "E-mail" });
    this.senha = page.getByRole("textbox", { name: /^Senha/ });
    this.entrar = page.getByRole("button", { name: "Entrar" });
  }

  async abrir() {
    await this.page.goto("/login");
    await expect(this.page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
  }

  async entrarComo({ email, senha }) {
    await this.email.fill(email);
    await this.senha.fill(senha);
    await this.entrar.click();
  }
}
