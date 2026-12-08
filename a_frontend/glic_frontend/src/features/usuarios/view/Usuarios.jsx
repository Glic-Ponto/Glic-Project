/* TL07: listagem administrativa com cadastro e edição de usuários. */
import { Link } from "react-router-dom";
import { Plus, Search, UsersRound } from "lucide-react";
import Botao from "../../../components/ui/Botao/Botao";
import Tabela from "../../../components/ui/Tabela/Tabela";
import Alerta from "../../../components/ui/Alerta/Alerta";
import { rotas } from "../../../constants/rotas";
import ModalUsuario from "./ModalUsuario";
import "./Usuarios.css";
import { useUsuariosViewModel } from "../viewmodel/useUsuariosViewModel";

export default function Usuarios() {
  const { usuarios, busca, setBusca, carregando, erro, sucesso, filtrados, modal, perfisPermitidos, ehProprio, podeEditar, motivoSemEdicao, abrirCadastro, abrirEdicao, fecharModal, concluir } = useUsuariosViewModel();
  const colunas = [
    { chave: "nome", titulo: "Nome" }, { chave: "email", titulo: "E-mail" }, { chave: "perfil", titulo: "Perfil" },
    { chave: "ativo", titulo: "Status", render: usuario => <span className={`usuarios__status ${usuario.ativo === false ? "usuarios__status--inativo" : ""}`}><span aria-hidden="true" />{usuario.ativo === false ? "Inativo" : "Ativo"}</span> },
    { chave: "editar", titulo: "Ação", render: usuario => ehProprio(usuario)
      ? <Link className="usuarios__editar" to={rotas.perfil} title={motivoSemEdicao(usuario)}>Editar</Link>
      : <button className="usuarios__editar" type="button" disabled={!podeEditar(usuario)} title={podeEditar(usuario) ? undefined : motivoSemEdicao(usuario)} aria-label={`Editar ${usuario.nome}`} onClick={() => abrirEdicao(usuario)}>Editar</button> }
  ];

  return <section className="pagina-usuarios" aria-labelledby="titulo-pagina">
    <header className="usuarios__cabecalho"><h1 id="titulo-pagina">Usuários</h1><Botao variante="terciario" onClick={abrirCadastro}><Plus size={16} aria-hidden="true" />Cadastrar usuário</Botao></header>
    {erro && <Alerta variante="erro">{erro}</Alerta>}
    {sucesso && <Alerta variante="sucesso">{sucesso}</Alerta>}
    <div className="usuarios__barra"><label><Search aria-hidden="true" /><span className="usuarios__sr-only">Buscar usuário</span><input value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Buscar por nome, e-mail ou perfil" /></label><span><UsersRound size={18} aria-hidden="true" />{usuarios.length} usuário(s)</span></div>
    <Tabela colunas={colunas} linhas={filtrados} carregando={carregando} vazio="Nenhum usuário encontrado." caption="Usuários cadastrados" />
    {modal && <ModalUsuario usuario={modal.usuario} perfisPermitidos={perfisPermitidos} onFechar={fecharModal} onSalvo={concluir} />}
  </section>;
}
