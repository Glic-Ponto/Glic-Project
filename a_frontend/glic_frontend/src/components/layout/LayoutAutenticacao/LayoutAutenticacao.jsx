import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, Package, ShoppingCart, Wallet } from "lucide-react";
import { rotas } from "../../../constants/rotas";
import "./LayoutAutenticacao.css";

const DESTAQUES = [
  { icone: ShoppingCart, texto: "Vendas e comprovantes" },
  { icone: Package, texto: "Estoque e fornecedores" },
  { icone: Wallet, texto: "Financeiro da oficina" }
];

export default function LayoutAutenticacao() {
  const { pathname } = useLocation();
  const emCadastro = pathname === rotas.cadastro;

  return <main className={`layout-autenticacao ${emCadastro ? "layout-autenticacao--cadastro" : ""}`}>
    <aside className="layout-autenticacao__vitrine">
      <img className={`layout-autenticacao__foto ${!emCadastro ? "layout-autenticacao__foto--ativa" : ""}`} src="/assets/oficina-login.png" alt="" />
      <img className={`layout-autenticacao__foto ${emCadastro ? "layout-autenticacao__foto--ativa" : ""}`} src="/assets/oficina-cadastro.png" alt="" />
      <div className="layout-autenticacao__vitrine-conteudo">
        <p className="layout-autenticacao__frase">Gestão afinada para <span>quem vive de som e performance.</span></p>
        <ul className="layout-autenticacao__destaques">
          {DESTAQUES.map(({ icone: Icone, texto }, indice) => <li key={texto} style={{ animationDelay: `${300 + indice * 120}ms` }}><Icone size={16} aria-hidden="true" />{texto}</li>)}
        </ul>
      </div>
      <div className="layout-autenticacao__equalizador" aria-hidden="true">
        {Array.from({ length: 18 }, (_, indice) => <span key={indice} style={{ animationDelay: `${(indice * 113) % 800}ms` }} />)}
      </div>
    </aside>

    <section className="layout-autenticacao__conteudo">
      <div className="layout-autenticacao__barra">
        <Link to="/" className="layout-autenticacao__voltar"><ArrowLeft size={16} aria-hidden="true" />Início</Link>
      </div>
      <div className="layout-autenticacao__cartao" key={pathname}>
        <Outlet />
      </div>
    </section>
  </main>;
}
