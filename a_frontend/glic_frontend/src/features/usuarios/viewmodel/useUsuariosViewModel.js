import { useEffect, useMemo, useState } from "react";
import { listarUsuarios } from "../model/usuariosModel";

/** ViewModel da tela Usuarios: estado, regras e chamadas ao Model. A View só exibe. */
export function useUsuariosViewModel() {
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let ativo = true;
    listarUsuarios().then((dados) => { if (ativo) setUsuarios(dados); }).catch(() => { if (ativo) setErro("Não foi possível carregar os usuários."); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);
  const filtrados = useMemo(() => usuarios.filter((usuario) => `${usuario.nome} ${usuario.email} ${usuario.perfil}`.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR"))), [usuarios, busca]);

  return { usuarios, busca, setBusca, carregando, erro, filtrados };
}
