package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import school.sptech.glic.entity.MovimentacaoEstoque;

import java.time.LocalDateTime;

public class MovimentacaoEstoqueResponseDto {

    @Schema(description = "Identificador da movimentação", example = "1")
    private Integer id;
    @Schema(description = "Identificador do produto", example = "1")
    private Integer produtoId;
    @Schema(description = "Nome do produto", example = "Película automotiva")
    private String produto;
    @Schema(description = "Tipo: SAIDA_VENDA, ENTRADA ou AJUSTE", example = "SAIDA_VENDA")
    private String tipo;
    @Schema(description = "Descrição do tipo para exibição", example = "Saída por venda")
    private String descricao;
    @Schema(description = "Quantidade (positiva para entrada, negativa para saída)", example = "-2")
    private Integer quantidade;
    @Schema(description = "Data da movimentação", example = "2026-10-27T09:30:00")
    private LocalDateTime data;
    @Schema(description = "Identificador da venda que gerou a saída", example = "3")
    private Integer vendaId;
    @Schema(description = "Observação", example = "Venda #0003")
    private String observacao;

    public MovimentacaoEstoqueResponseDto(MovimentacaoEstoque mov) {
        this.id = mov.getIdMovimentacaoEstoque();
        this.produtoId = mov.getProduto().getIdProduto();
        this.produto = mov.getProduto().getNome();
        this.tipo = mov.getTipo();
        this.descricao = switch (mov.getTipo()) {
            case MovimentacaoEstoque.SAIDA_VENDA -> "Saída por venda";
            case MovimentacaoEstoque.ENTRADA -> "Entrada de estoque";
            default -> "Ajuste de estoque";
        };
        this.quantidade = mov.getQuantidade();
        this.data = mov.getDataMovimentacao();
        this.vendaId = mov.getVenda() != null ? mov.getVenda().getIdVenda() : null;
        this.observacao = mov.getObservacao();
    }

    public Integer getId() { return id; }
    public Integer getProdutoId() { return produtoId; }
    public String getProduto() { return produto; }
    public String getTipo() { return tipo; }
    public String getDescricao() { return descricao; }
    public Integer getQuantidade() { return quantidade; }
    public LocalDateTime getData() { return data; }
    public Integer getVendaId() { return vendaId; }
    public String getObservacao() { return observacao; }
}
