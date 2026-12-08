import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { perfis } from "../../../constants/permissoes";
import { listarUsuarios } from "../model/usuariosModel";

/** ViewModel da tela Usuarios: lista, busca, permissões e controle dos modais. A View só exibe. */
export function useUsuariosViewModel() {
  const { usuario: logado, sincronizarUsuario, sair } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [modal, setModal] = useState(null);

  useEffect(() => {
    let ativo = true;
    listarUsuarios().then((dados) => { if (ativo) setUsuarios(dados); }).catch(() => { if (ativo) setErro("Não foi possível carregar os usuários."); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);
  const filtrados = useMemo(() => usuarios.filter((usuario) => `${usuario.nome} ${usuario.email} ${usuario.perfil}`.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR"))), [usuarios, busca]);

  // Administrador gerencia todos os perfis; gerente gerencia gerentes e funcionários (e a própria conta).
  const ehAdmin = logado?.perfil === perfis.admin;
  const perfisPermitidos = ehAdmin ? [perfis.admin, perfis.gerente, perfis.funcionario] : [perfis.gerente, perfis.funcionario];
  const ehProprio = useCallback(usuario => usuario.id === logado?.id, [logado?.id]);
  const podeEditar = useCallback(usuario => ehProprio(usuario) || ehAdmin || usuario.perfil !== perfis.admin, [ehAdmin, ehProprio]);
  const motivoSemEdicao = "Somente administradores editam contas de administrador";

  const abrirCadastro = () => { setSucesso(""); setModal({ modo: "novo" }); };
  const abrirEdicao = usuario => { if (!podeEditar(usuario)) return; setSucesso(""); setModal({ modo: "editar", usuario, propria: ehProprio(usuario) }); };
  const fecharModal = () => setModal(null);
  function concluir(salvo) {
    setUsuarios(atual => {
      const existe = atual.some(u => u.id === salvo.id);
      const lista = existe ? atual.map(u => (u.id === salvo.id ? salvo : u)) : [...atual, salvo];
      return lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    });
    // Própria conta: atualiza a sessão (a rota redireciona se o perfil perder acesso); conta inativa encerra a sessão.
    if (ehProprio(salvo)) { if (salvo.ativo === false) { sair(); return; } sincronizarUsuario(salvo); }
    setSucesso(modal?.modo === "novo" ? `Usuário ${salvo.nome} cadastrado.` : `Usuário ${salvo.nome} atualizado.`);
    setModal(null);
  }

  return { usuarios, busca, setBusca, carregando, erro, sucesso, filtrados, modal, perfisPermitidos, podeEditar, motivoSemEdicao, abrirCadastro, abrirEdicao, fecharModal, concluir };
}
