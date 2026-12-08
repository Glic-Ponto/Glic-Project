import DialogoVenda from "../../../components/vendas/DialogoVenda";
import Botao from "../../../components/ui/Botao/Botao";
import CampoTexto from "../../../components/ui/CampoTexto/CampoTexto";
import Seletor from "../../../components/ui/Seletor/Seletor";
import ControleSegmentado from "../../../components/ui/ControleSegmentado/ControleSegmentado";
import Alerta from "../../../components/ui/Alerta/Alerta";
import { permissoes } from "../../../constants/permissoes";
import { rotas } from "../../../constants/rotas";
import { useFormularioUsuarioViewModel } from "../viewmodel/useFormularioUsuarioViewModel";

const rotulosPerfil = { ADMIN: "Administrador", GERENTE: "Gerente", FUNCIONARIO: "Funcionário" };
const opcoesStatus = [{ value: "ativo", label: "Ativo" }, { value: "inativo", label: "Inativo" }];

export default function ModalUsuario({ usuario, propria = false, perfisPermitidos, onFechar, onSalvo }) {
  const { edicao, dados, erros, erro, enviando, refs, alterar, enviar } = useFormularioUsuarioViewModel({ usuario, perfisPermitidos, onSalvo });
  const fechar = () => { if (!enviando) onFechar(); };
  const campo = chave => evento => alterar(chave, evento.target.value);

  return <DialogoVenda titulo={edicao ? `Editar ${usuario.nome}` : "Cadastrar usuário"} onFechar={fechar} classe="usuarios__dialogo">
    <form className="usuarios__formulario" onSubmit={enviar} noValidate>
      {erro && <Alerta variante="erro">{erro}</Alerta>}
      <CampoTexto ref={refs.nome} id="usuario-nome" label="Nome" valor={dados.nome} onChange={campo("nome")} erro={erros.nome} maxLength={100} autoComplete="off" desabilitado={enviando} required />
      <CampoTexto ref={refs.email} id="usuario-email" label="E-mail" tipo="email" valor={dados.email} onChange={campo("email")} erro={erros.email} maxLength={100} autoComplete="off" desabilitado={enviando} required />
      <Seletor id="usuario-perfil" label="Perfil *" valor={dados.perfil} onChange={campo("perfil")} erro={erros.perfil} desabilitado={enviando} opcoes={perfisPermitidos.map(perfil => ({ value: perfil, label: rotulosPerfil[perfil] }))} />
      {edicao && <div className="usuarios__campo-status">
        <span id="usuario-status-rotulo">Status</span>
        <ControleSegmentado rotulo="Status da conta" opcoes={opcoesStatus} valor={dados.ativo ? "ativo" : "inativo"} onChange={valor => alterar("ativo", valor === "ativo")} desabilitado={enviando} />
        {!dados.ativo && <small>Conta inativa não consegue entrar no sistema.</small>}
      </div>}
      {propria && !dados.ativo && <Alerta variante="alerta">Ao salvar, sua sessão será encerrada, pois esta é a sua conta.</Alerta>}
      {propria && dados.ativo && !permissoes[rotas.usuarios].includes(dados.perfil) && <Alerta variante="alerta">Com este perfil você perderá o acesso à tela de Usuários e voltará ao Dashboard.</Alerta>}
      <CampoTexto ref={refs.senha} id="usuario-senha" label={edicao ? "Nova senha" : "Senha"} tipo="password" valor={dados.senha} onChange={campo("senha")} erro={erros.senha} ajuda={edicao ? "Deixe em branco para manter a senha atual." : undefined} maxLength={255} autoComplete="new-password" desabilitado={enviando} required={!edicao} />
      <CampoTexto ref={refs.confirmarSenha} id="usuario-confirmar-senha" label="Confirmar senha" tipo="password" valor={dados.confirmarSenha} onChange={campo("confirmarSenha")} erro={erros.confirmarSenha} maxLength={255} autoComplete="new-password" desabilitado={enviando} required={!edicao || Boolean(dados.senha)} />
      <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={fechar} desabilitado={enviando}>Cancelar</Botao><Botao tipo="submit" carregando={enviando}>{edicao ? "Salvar alterações" : "Cadastrar"}</Botao></div>
    </form>
  </DialogoVenda>;
}
