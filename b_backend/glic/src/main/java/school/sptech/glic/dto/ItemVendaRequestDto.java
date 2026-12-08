package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public class ItemVendaRequestDto {

    @Schema(description = "Tipo do item: PRODUTO ou SERVICO", example = "PRODUTO")
    @NotBlank(message = "Informe o tipo do item (PRODUTO ou SERVICO)")
    private String tipo;

    @Schema(description = "Identificador do produto no estoque (obrigatório para PRODUTO)", example = "1")
    private Integer produtoId;

    @Schema(description = "Descrição do serviço (obrigatória para SERVICO)", example = "Aplicação de película")
    @Size(max = 100, message = "A descrição do serviço deve ter no máximo 100 caracteres")
    private String descricao;

    @Schema(description = "Área de aplicação do serviço", example = "Vidros laterais")
    @Size(max = 100, message = "A área deve ter no máximo 100 caracteres")
    private String area;

    @Schema(description = "Tipo de veículo do serviço", example = "Hatch")
    @Size(max = 40, message = "O tipo de veículo deve ter no máximo 40 caracteres")
    private String tipoVeiculo;

    @Schema(description = "Quantidade", example = "1")
    @NotNull(message = "A quantidade é obrigatória")
    @Positive(message = "A quantidade deve ser maior que zero")
    @Max(value = 999, message = "A quantidade deve ser no máximo 999")
    private Integer quantidade;

    @Schema(description = "Preço unitário. Para produto, deve ser o preço atual do estoque", example = "180.0")
    @NotNull(message = "O preço é obrigatório")
    @PositiveOrZero(message = "O preço não pode ser negativo")
    private Double preco;

    public ItemVendaRequestDto() {
    }

    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public Integer getProdutoId() { return produtoId; }
    public void setProdutoId(Integer produtoId) { this.produtoId = produtoId; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }
    public String getTipoVeiculo() { return tipoVeiculo; }
    public void setTipoVeiculo(String tipoVeiculo) { this.tipoVeiculo = tipoVeiculo; }
    public Integer getQuantidade() { return quantidade; }
    public void setQuantidade(Integer quantidade) { this.quantidade = quantidade; }
    public Double getPreco() { return preco; }
    public void setPreco(Double preco) { this.preco = preco; }
}
