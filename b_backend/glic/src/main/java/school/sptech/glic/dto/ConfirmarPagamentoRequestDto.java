package school.sptech.glic.dto;

import jakarta.validation.constraints.NotBlank;

public class ConfirmarPagamentoRequestDto {
    @NotBlank(message = "O usuário responsável é obrigatório")
    private String usuarioId;
    public String getUsuarioId() { return usuarioId; }
    public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }
}
