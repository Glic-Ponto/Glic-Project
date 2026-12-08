package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import school.sptech.glic.entity.ItemVenda;
import school.sptech.glic.entity.Produto;

public class ItemVendaResponseDto {

    @Schema(description = "Identificador do item da venda", example = "1")
    private Integer id;
    @Schema(description = "Tipo do item: PRODUTO ou SERVICO", example = "PRODUTO")
    private String tipo;
    @Schema(description = "Identificador do produto vendido (nulo para serviço)", example = "1")
    private Integer produtoId;
    @Schema(description = "Nome do produto ou descrição do serviço", example = "Película automotiva")
    private String nome;
    @Schema(description = "Categoria do produto (\"Serviços\" para serviço)", example = "Películas")
    private String categoria;
    @Schema(description = "Marca do produto", example = "Glic")
    private String marca;
    @Schema(description = "Unidade de medida do produto", example = "un.")
    private String unidade;
    @Schema(description = "Área de aplicação do serviço", example = "Vidros laterais")
    private String area;
    @Schema(description = "Tipo de veículo do serviço", example = "Hatch")
    private String tipoVeiculo;
    @Schema(description = "Quantidade vendida", example = "2")
    private Integer quantidade;
    @Schema(description = "Preço unitário no momento da venda", example = "180.0")
    private Double precoUnitario;
    @Schema(description = "Subtotal do item (preço unitário x quantidade)", example = "360.0")
    private Double subtotal;

    public ItemVendaResponseDto() {
    }

    public ItemVendaResponseDto(ItemVenda item) {
        Produto produto = item.getProduto();
        this.id = item.getIdItemVenda();
        this.tipo = item.getTipoEfetivo();
        this.produtoId = produto != null ? produto.getIdProduto() : null;
        this.nome = item.getDescricaoEfetiva();
        this.categoria = produto != null ? produto.getCategoria() : "Serviços";
        this.marca = produto != null ? produto.getMarca() : null;
        this.unidade = produto != null ? produto.getUnidade() : null;
        this.area = item.getArea();
        this.tipoVeiculo = item.getTipoVeiculo();
        this.quantidade = item.getQuantidade();
        this.precoUnitario = item.getPrecoUnitario();
        this.subtotal = item.getSubtotal();
    }

    public Integer getId() { return id; }
    public String getTipo() { return tipo; }
    public Integer getProdutoId() { return produtoId; }
    public String getNome() { return nome; }
    public String getCategoria() { return categoria; }
    public String getMarca() { return marca; }
    public String getUnidade() { return unidade; }
    public String getArea() { return area; }
    public String getTipoVeiculo() { return tipoVeiculo; }
    public Integer getQuantidade() { return quantidade; }
    public Double getPrecoUnitario() { return precoUnitario; }
    public Double getSubtotal() { return subtotal; }
}
