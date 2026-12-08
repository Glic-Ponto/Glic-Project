package school.sptech.glic.dto;

import jakarta.validation.constraints.*;

public class AjusteEstoqueRequestDto {
    @NotNull @Positive private Integer produtoId;
    @NotNull @PositiveOrZero private Integer quantidadeNova;
    @NotNull @Positive private Integer usuarioId;
    @NotBlank @Size(max = 200) private String motivo;
    @NotBlank @Size(max = 36) private String chaveOperacao;
    public Integer getProdutoId() { return produtoId; }
    public void setProdutoId(Integer valor) { produtoId = valor; }
    public Integer getQuantidadeNova() { return quantidadeNova; }
    public void setQuantidadeNova(Integer valor) { quantidadeNova = valor; }
    public Integer getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Integer valor) { usuarioId = valor; }
    public String getMotivo() { return motivo; }
    public void setMotivo(String valor) { motivo = valor; }
    public String getChaveOperacao() { return chaveOperacao; }
    public void setChaveOperacao(String valor) { chaveOperacao = valor; }
}
