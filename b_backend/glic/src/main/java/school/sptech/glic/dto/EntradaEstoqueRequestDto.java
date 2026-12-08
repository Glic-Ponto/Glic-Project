package school.sptech.glic.dto;

import jakarta.validation.constraints.*;

public class EntradaEstoqueRequestDto {
    @NotNull @Positive private Integer produtoId;
    @NotNull @Positive private Integer quantidade;
    @NotNull @Positive private Integer usuarioId;
    @NotBlank @Size(max = 36) private String chaveOperacao;
    @NotNull @PositiveOrZero private Double precoUnitario;
    @Size(max = 100) private String fornecedor;
    @Size(max = 200) private String observacao;
    public Integer getProdutoId() { return produtoId; }
    public void setProdutoId(Integer valor) { produtoId = valor; }
    public Integer getQuantidade() { return quantidade; }
    public void setQuantidade(Integer valor) { quantidade = valor; }
    public Integer getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Integer valor) { usuarioId = valor; }
    public String getChaveOperacao() { return chaveOperacao; }
    public void setChaveOperacao(String valor) { chaveOperacao = valor; }
    public Double getPrecoUnitario() { return precoUnitario; }
    public void setPrecoUnitario(Double valor) { precoUnitario = valor; }
    public String getFornecedor() { return fornecedor; }
    public void setFornecedor(String valor) { fornecedor = valor; }
    public String getObservacao() { return observacao; }
    public void setObservacao(String valor) { observacao = valor; }
}
