package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cadastro e edição de usuários pela tela de gestão (gerente ou administrador). */
public class UsuarioGestaoRequestDto {

    @Schema(description = "Nome do usuário", example = "Vânia Funcionária")
    @NotBlank(message = "O nome é obrigatório")
    @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres")
    private String nome;

    @Schema(description = "E-mail do usuário", example = "funcionario@glic.local")
    @NotBlank(message = "O e-mail é obrigatório")
    @Email(message = "O e-mail deve ser válido")
    @Size(max = 100, message = "O e-mail deve ter no máximo 100 caracteres")
    private String email;

    @Schema(description = "Perfil de acesso", example = "FUNCIONARIO", allowableValues = {"ADMIN", "GERENTE", "FUNCIONARIO"})
    @NotBlank(message = "O perfil é obrigatório")
    private String perfil;

    @Schema(description = "Conta ativa. Se omitido no cadastro, a conta nasce ativa; na edição mantém o valor atual.", example = "true")
    private Boolean ativo;

    @Schema(description = "Senha. Obrigatória no cadastro; na edição, preencher só para redefinir.", example = "Glic123!")
    @Size(max = 255, message = "A senha deve ter no máximo 255 caracteres")
    private String senha;

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPerfil() { return perfil; }
    public void setPerfil(String perfil) { this.perfil = perfil; }
    public Boolean getAtivo() { return ativo; }
    public void setAtivo(Boolean ativo) { this.ativo = ativo; }
    public String getSenha() { return senha; }
    public void setSenha(String senha) { this.senha = senha; }
}
