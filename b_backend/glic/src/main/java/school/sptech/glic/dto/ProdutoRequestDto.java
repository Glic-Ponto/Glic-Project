package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public class ProdutoRequestDto {

    @Schema(description = "Nome do produto", example = "Central multimídia")
    @NotBlank(message = "O nome do produto é obrigatório")
    @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres")
    private String nome;

    @Schema(description = "Categoria do produto", example = "Multimídia")
    @NotBlank(message = "A categoria é obrigatória")
    @Size(max = 100, message = "A categoria deve ter no máximo 100 caracteres")
    private String categoria;

    @Schema(description = "Marca do produto", example = "Universal")
    @NotBlank(message = "A marca é obrigatória")
    @Size(max = 80, message = "A marca deve ter no máximo 80 caracteres")
    private String marca;

    @Schema(description = "Fornecedor do produto (opcional)", example = "Pioneer Distribuidora")
    @Size(max = 100, message = "O fornecedor deve ter no máximo 100 caracteres")
    private String fornecedor;

    @Schema(description = "Quantidade em estoque", example = "5")
    @NotNull(message = "A quantidade é obrigatória")
    @PositiveOrZero(message = "A quantidade não pode ser negativa")
    private Integer quantidade;

    @Schema(description = "Preço de venda", example = "890.0")
    @NotNull(message = "O preço é obrigatório")
    @PositiveOrZero(message = "O preço não pode ser negativo")
    private Double preco;

    @Schema(description = "Estoque mínimo antes de gerar alerta", example = "2")
    @NotNull(message = "O estoque mínimo é obrigatório")
    @PositiveOrZero(message = "O estoque mínimo não pode ser negativo")
    private Integer minimo;

    @Schema(description = "Unidade de medida", example = "un.")
    @NotBlank(message = "A unidade de medida é obrigatória")
    @Size(max = 20, message = "A unidade deve ter no máximo 20 caracteres")
    private String unidade;

    @Schema(description = "Imagem do produto em base64 (data URL), opcional", example = "data:image/png;base64,iVBORw0KGgo...")
    private String imagem;

    @Schema(description = "Usuário responsável pela quantidade inicial ou alteração do saldo")
    private Integer usuarioId;
    @Schema(description = "Motivo obrigatório quando a quantidade de um produto existente é alterada")
    private String motivoAjuste;
    @Schema(description = "Chave de idempotência para mudança de quantidade")
    private String chaveOperacao;

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }
    public String getMarca() { return marca; }
    public void setMarca(String marca) { this.marca = marca; }
    public String getFornecedor() { return fornecedor; }
    public void setFornecedor(String fornecedor) { this.fornecedor = fornecedor; }
    public Integer getQuantidade() { return quantidade; }
    public void setQuantidade(Integer quantidade) { this.quantidade = quantidade; }
    public Double getPreco() { return preco; }
    public void setPreco(Double preco) { this.preco = preco; }
    public Integer getMinimo() { return minimo; }
    public void setMinimo(Integer minimo) { this.minimo = minimo; }
    public String getUnidade() { return unidade; }
    public void setUnidade(String unidade) { this.unidade = unidade; }
    public String getImagem() { return imagem; }
    public void setImagem(String imagem) { this.imagem = imagem; }
    public Integer getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Integer valor) { usuarioId = valor; }
    public String getMotivoAjuste() { return motivoAjuste; }
    public void setMotivoAjuste(String valor) { motivoAjuste = valor; }
    public String getChaveOperacao() { return chaveOperacao; }
    public void setChaveOperacao(String valor) { chaveOperacao = valor; }
}
