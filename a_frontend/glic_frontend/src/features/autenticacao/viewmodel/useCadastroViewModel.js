import { useRef, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { textos } from "../../../constants/textos";

const vazio = { nome: "", email: "", senha: "", confirmarSenha: "" };
const emailValido = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const NIVEIS_SENHA = [["fraca", "Fraca"], ["fraca", "Fraca"], ["media", "Média"], ["boa", "Boa"], ["forte", "Forte"]];

/** Força da senha (0 a 4 pontos): tamanho, maiúsculas e minúsculas, números e símbolos. */
export function forcaDaSenha(senha) {
  const pontos = [senha.length >= 8, /[A-Z]/.test(senha) && /[a-z]/.test(senha), /\d/.test(senha), /[^A-Za-z0-9]/.test(senha)].filter(Boolean).length;
  const [nivel, rotulo] = NIVEIS_SENHA[pontos];
  return { pontos, nivel, rotulo };
}

/** ViewModel do cadastro: dados do formulário, validação e criação da conta. */
export function useCadastroViewModel() {
  const { cadastrar } = useAuth();
  const [dados, setDados] = useState(vazio);
  const [erros, setErros] = useState({});
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("sucesso");
  const [carregando, setCarregando] = useState(false);
  const refs = { nome: useRef(null), email: useRef(null), senha: useRef(null), confirmarSenha: useRef(null) };

  function alterar(campo, valor) {
    setDados(atual => ({ ...atual, [campo]: valor }));
    setErros(atual => ({ ...atual, [campo]: "" }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setMensagem("");
    const novosErros = {};
    if (!dados.nome.trim()) novosErros.nome = textos.comuns.campoObrigatorio;
    if (!dados.email.trim()) novosErros.email = textos.comuns.campoObrigatorio;
    else if (!emailValido(dados.email)) novosErros.email = textos.comuns.emailInvalido;
    if (!dados.senha) novosErros.senha = textos.comuns.campoObrigatorio;
    if (!dados.confirmarSenha) novosErros.confirmarSenha = textos.comuns.campoObrigatorio;
    const senhasDiferentes = dados.senha && dados.confirmarSenha && dados.senha !== dados.confirmarSenha;
    if (senhasDiferentes) novosErros.confirmarSenha = textos.cadastro.erroSenha;
    setErros(novosErros);
    const primeiroErro = Object.keys(novosErros)[0];
    if (primeiroErro) {
      refs[primeiroErro].current?.focus();
      if (senhasDiferentes) {
        setTipoMensagem("erro");
        setMensagem(textos.cadastro.erroSenha);
      }
      return;
    }
    setCarregando(true);
    try {
      await cadastrar({ nome: dados.nome, email: dados.email, senha: dados.senha });
      setTipoMensagem("sucesso");
      setMensagem(textos.cadastro.sucesso);
      setDados(vazio);
    } catch (erro) {
      setTipoMensagem("erro");
      setMensagem(erro.message || textos.comuns.erroConexao);
    } finally {
      setCarregando(false);
    }
  }

  return { dados, erros, mensagem, tipoMensagem, carregando, refs, forca: forcaDaSenha(dados.senha), alterar, enviar };
}
