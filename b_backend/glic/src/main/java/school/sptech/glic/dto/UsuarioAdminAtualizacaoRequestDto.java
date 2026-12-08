package school.sptech.glic.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class UsuarioAdminAtualizacaoRequestDto {
    @NotBlank @Size(max = 100)
    private String nome;
    @NotBlank @Email @Size(max = 100)
    private String email;
    @NotBlank @Pattern(regexp = "ADMIN|GERENTE|FUNCIONARIO")
    private String perfil;
    @NotNull
    private Boolean ativo;

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPerfil() { return perfil; }
    public void setPerfil(String perfil) { this.perfil = perfil; }
    public Boolean getAtivo() { return ativo; }
    public void setAtivo(Boolean ativo) { this.ativo = ativo; }
}
