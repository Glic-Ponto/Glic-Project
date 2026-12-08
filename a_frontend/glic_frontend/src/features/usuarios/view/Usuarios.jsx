/* TL07: listagem administrativa. Cadastro e edição serão ativados com a API. */
import { Plus, Search, UsersRound } from "lucide-react";
import Botao from "../../../components/ui/Botao/Botao";
import Tabela from "../../../components/ui/Tabela/Tabela";
import Alerta from "../../../components/ui/Alerta/Alerta";
import "./Usuarios.css";
import { useUsuariosViewModel } from "../viewmodel/useUsuariosViewModel";

export default function Usuarios() {
  const { usuarios, busca, setBusca, carregando, erro, filtrados } = useUsuariosViewModel();
  const colunas = [
    { chave: "nome", titulo: "Nome" }, { chave: "email", titulo: "E-mail" }, { chave: "perfil", titulo: "Perfil" },
    { chave: "ativo", titulo: "Status", render: usuario => <span className={`usuarios__status ${usuario.ativo === false ? "usuarios__status--inativo" : ""}`}><span aria-hidden="true" />{usuario.ativo === false ? "Inativo" : "Ativo"}</span> },
    { chave: "editar", titulo: "Ação", render: () => <button className="usuarios__editar" type="button" disabled title="Edição será disponibilizada em breve">Editar</button> }
  ];

  return <section className="pagina-usuarios" aria-labelledby="titulo-pagina">
    <header className="usuarios__cabecalho"><h1 id="titulo-pagina">Usuários</h1><Botao desabilitado title="Cadastro de usuários será disponibilizado em breve"><Plus size={16} aria-hidden="true" />Cadastrar usuário</Botao></header>
    {erro && <Alerta variante="erro">{erro}</Alerta>}
    <div className="usuarios__barra"><label><Search aria-hidden="true" /><span className="usuarios__sr-only">Buscar usuário</span><input value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Buscar por nome, e-mail ou perfil" /></label><span><UsersRound size={18} aria-hidden="true" />{usuarios.length} usuário(s)</span></div>
    <Tabela colunas={colunas} linhas={filtrados} carregando={carregando} vazio="Nenhum usuário encontrado." caption="Usuários cadastrados" />
  </section>;
}
