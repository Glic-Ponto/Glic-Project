import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, UsersRound } from "lucide-react";
import { atualizarUsuarioAdministrativo, cadastrarUsuario, listarUsuarios } from "../../services/usuariosService";
import Botao from "../../components/ui/Botao/Botao";
import Tabela from "../../components/ui/Tabela/Tabela";
import Alerta from "../../components/ui/Alerta/Alerta";
import CampoTexto from "../../components/ui/CampoTexto/CampoTexto";
import DialogoVenda from "../../components/vendas/DialogoVenda";
import "./Usuarios.css";

const vazio = { nome: "", email: "", senha: "", perfil: "FUNCIONARIO", ativo: true };

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [edicao, setEdicao] = useState(null);
  const [dados, setDados] = useState(vazio);

  const carregar = useCallback(async () => {
    setCarregando(true); setErro("");
    try { setUsuarios(await listarUsuarios()); }
    catch (falha) { setErro(falha.message || "Não foi possível carregar os usuários."); }
    finally { setCarregando(false); }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const filtrados = useMemo(() => usuarios.filter(usuario => {
    const texto = `${usuario.nome} ${usuario.email} ${usuario.perfil}`.toLocaleLowerCase("pt-BR");
    return texto.includes(busca.trim().toLocaleLowerCase("pt-BR")) && (filtroStatus === "todos" || (filtroStatus === "ativos") === Boolean(usuario.ativo));
  }), [usuarios, busca, filtroStatus]);

  function abrirCadastro() { setDados(vazio); setEdicao("novo"); setMensagem(""); }
  function abrirEdicao(usuario) {
    setDados({ nome: usuario.nome, email: usuario.email, senha: "", perfil: usuario.perfil, ativo: usuario.ativo });
    setEdicao(usuario); setMensagem("");
  }
  async function salvar(evento) {
    evento.preventDefault(); setSalvando(true); setMensagem("");
    try {
      if (edicao === "novo") {
        await cadastrarUsuario({ nome: dados.nome.trim(), email: dados.email.trim(), senha: dados.senha, perfil: dados.perfil });
        setMensagem("Usuário cadastrado com sucesso.");
      } else {
        await atualizarUsuarioAdministrativo(edicao.id, { nome: dados.nome.trim(), email: dados.email.trim(), perfil: dados.perfil, ativo: dados.ativo });
        setMensagem("Usuário atualizado com sucesso.");
      }
      setEdicao(null);
      await carregar();
    } catch (falha) { setErro(falha.message || "Não foi possível salvar o usuário."); }
    finally { setSalvando(false); }
  }

  const colunas = [
    { chave: "nome", titulo: "Nome" }, { chave: "email", titulo: "E-mail" }, { chave: "perfil", titulo: "Perfil" },
    { chave: "ativo", titulo: "Status", render: usuario => <span className={`usuarios__status ${!usuario.ativo ? "usuarios__status--inativo" : ""}`}><span aria-hidden="true" />{usuario.ativo ? "Ativo" : "Inativo"}</span> },
    { chave: "editar", titulo: "Ação", render: usuario => <button className="usuarios__editar" type="button" onClick={() => abrirEdicao(usuario)}>Editar</button> }
  ];

  return <section className="pagina-usuarios" aria-labelledby="titulo-pagina">
    <header className="usuarios__cabecalho"><h1 id="titulo-pagina">Usuários</h1><Botao onClick={abrirCadastro}><Plus size={16} aria-hidden="true" />Cadastrar usuário</Botao></header>
    {erro && <Alerta variante="erro">{erro}</Alerta>}{mensagem && <Alerta variante="sucesso">{mensagem}</Alerta>}
    <div className="usuarios__barra"><label><Search aria-hidden="true" /><span className="usuarios__sr-only">Buscar usuário</span><input value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Buscar por nome, e-mail ou perfil" /></label>
      <label className="usuarios__filtro">Status<select value={filtroStatus} onChange={evento => setFiltroStatus(evento.target.value)}><option value="todos">Todos</option><option value="ativos">Ativos</option><option value="inativos">Inativos</option></select></label>
      <span><UsersRound size={18} aria-hidden="true" />{usuarios.length} usuário(s)</span></div>
    <Tabela colunas={colunas} linhas={filtrados} carregando={carregando} vazio={erro ? "Não foi possível carregar a lista." : "Nenhum usuário encontrado."} caption="Usuários cadastrados" />
    {edicao && <DialogoVenda titulo={edicao === "novo" ? "Cadastrar usuário" : "Editar usuário"} onFechar={() => { if (!salvando) setEdicao(null); }} classe="usuarios-dialogo">
      <form onSubmit={salvar} className="usuarios__form" noValidate>
        {erro && <Alerta variante="erro">{erro}</Alerta>}
        <CampoTexto id="usuario-nome" label="Nome" valor={dados.nome} onChange={e => setDados({ ...dados, nome: e.target.value })} required desabilitado={salvando} />
        <CampoTexto id="usuario-email" label="E-mail" tipo="email" valor={dados.email} onChange={e => setDados({ ...dados, email: e.target.value })} required desabilitado={salvando} />
        {edicao === "novo" && <CampoTexto id="usuario-senha" label="Senha inicial" tipo="password" valor={dados.senha} onChange={e => setDados({ ...dados, senha: e.target.value })} required desabilitado={salvando} />}
        <label htmlFor="usuario-perfil">Perfil<select id="usuario-perfil" value={dados.perfil} onChange={e => setDados({ ...dados, perfil: e.target.value })} disabled={salvando}><option value="FUNCIONARIO">Funcionário</option><option value="GERENTE">Gerente</option><option value="ADMIN">Administrador</option></select></label>
        {edicao !== "novo" && <label className="usuarios__ativo"><input type="checkbox" checked={dados.ativo} onChange={e => setDados({ ...dados, ativo: e.target.checked })} disabled={salvando} /> Conta ativa</label>}
        <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setEdicao(null)} desabilitado={salvando}>Cancelar</Botao><Botao tipo="submit" carregando={salvando}>Salvar</Botao></div>
      </form>
    </DialogoVenda>}
  </section>;
}
