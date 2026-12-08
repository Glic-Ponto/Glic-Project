package school.sptech.glic.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class UsuarioAdminCadastroRequestDto {
    @NotBlank @Size(max = 100)
    private String nome;
    @NotBlank @Email @Size(max = 100)
    private String email;
    @NotBlank @Size(max = 255)
    private String senha;
    @NotBlank @Pattern(regexp = "ADMIN|GERENTE|FUNCIONARIO")
    private String perfil;

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getSenha() { return senha; }
    public void setSenha(String senha) { this.senha = senha; }
    public String getPerfil() { return perfil; }
    public void setPerfil(String perfil) { this.perfil = perfil; }
}
