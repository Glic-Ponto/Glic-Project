package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public class EntradaEstoqueRequestDto {

    @Schema(description = "Quantidade que entrou no estoque", example = "10")
    @NotNull(message = "A quantidade é obrigatória")
    @Positive(message = "A quantidade deve ser maior que zero")
    private Integer quantidade;

    @Schema(description = "Preço de custo unitário", example = "95.0")
    @NotNull(message = "O preço unitário é obrigatório")
    @PositiveOrZero(message = "O preço unitário não pode ser negativo")
    private Double precoUnitario;

    @Schema(description = "Fornecedor", example = "3M Auto Film")
    @Size(max = 100, message = "O fornecedor deve ter no máximo 100 caracteres")
    private String fornecedor;

    @Schema(description = "Observação", example = "Reposição de bobinas")
    @Size(max = 200, message = "A observação deve ter no máximo 200 caracteres")
    private String observacao;

    public Integer getQuantidade() { return quantidade; }
    public void setQuantidade(Integer quantidade) { this.quantidade = quantidade; }
    public Double getPrecoUnitario() { return precoUnitario; }
    public void setPrecoUnitario(Double precoUnitario) { this.precoUnitario = precoUnitario; }
    public String getFornecedor() { return fornecedor; }
    public void setFornecedor(String fornecedor) { this.fornecedor = fornecedor; }
    public String getObservacao() { return observacao; }
    public void setObservacao(String observacao) { this.observacao = observacao; }
}
