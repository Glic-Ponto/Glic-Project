/* TL08: painel escuro de imagem ocupa cerca de 32% da largura e contém IMG centralizado. No painel claro, o título Cadastro fica próximo ao topo e quatro campos aparecem empilhados em ordem. O botão Criar conta fica centralizado próximo à base; não há campo de perfil no wireframe. */
import { Link } from "react-router-dom";
import { textos } from "../../../constants/textos";
import { rotas } from "../../../constants/rotas";
import CampoTexto from "../../../components/ui/CampoTexto/CampoTexto";
import Botao from "../../../components/ui/Botao/Botao";
import Alerta from "../../../components/ui/Alerta/Alerta";
import { useCadastroViewModel } from "../viewmodel/useCadastroViewModel";
import "./Cadastro.css";

export default function Cadastro() {
  const { dados, erros, mensagem, tipoMensagem, carregando, refs, alterar, enviar } = useCadastroViewModel();

  return <section className="pagina-cadastro" aria-labelledby="cadastro-titulo">
    <h1 id="cadastro-titulo">{textos.cadastro.titulo}</h1>
    <form className="pagina-cadastro__formulario" onSubmit={enviar} noValidate>
      {mensagem && <Alerta variante={tipoMensagem}>{mensagem}</Alerta>}
      <CampoTexto ref={refs.nome} id="cadastro-nome" label={textos.cadastro.nome} valor={dados.nome} onChange={(evento) => alterar("nome", evento.target.value)} erro={erros.nome} autoComplete="name" desabilitado={carregando} required />
      <CampoTexto ref={refs.email} id="cadastro-email" label={textos.cadastro.email} tipo="email" valor={dados.email} onChange={(evento) => alterar("email", evento.target.value)} erro={erros.email} autoComplete="email" desabilitado={carregando} required />
      <CampoTexto ref={refs.senha} id="cadastro-senha" label={textos.cadastro.senha} tipo="password" valor={dados.senha} onChange={(evento) => alterar("senha", evento.target.value)} erro={erros.senha} autoComplete="new-password" desabilitado={carregando} required />
      <CampoTexto ref={refs.confirmarSenha} id="cadastro-confirmar-senha" label={textos.cadastro.confirmarSenha} tipo="password" valor={dados.confirmarSenha} onChange={(evento) => alterar("confirmarSenha", evento.target.value)} erro={erros.confirmarSenha} autoComplete="new-password" desabilitado={carregando} required />
      <div className="pagina-cadastro__acao"><Botao tipo="submit" tamanho="grande" carregando={carregando} desabilitado={carregando}>{textos.cadastro.criarConta}</Botao><p className="pagina-cadastro__login">Já possui conta? <Link to={rotas.login}>Faça login</Link></p></div>
    </form>
  </section>;
}
