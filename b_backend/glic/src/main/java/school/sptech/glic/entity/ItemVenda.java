package school.sptech.glic.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

@Entity
@Table(name = "item_venda")
public class ItemVenda {

    public static final String TIPO_PRODUTO = "PRODUTO";
    public static final String TIPO_SERVICO = "SERVICO";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_item_venda")
    private Integer idItemVenda;

    @ManyToOne
    @JoinColumn(name = "id_venda", nullable = false)
    @JsonBackReference
    private Venda venda;

    @Column(name = "tipo", length = 20)
    private String tipo; // PRODUTO, SERVICO

    // Obrigatório para produto; nulo para serviço digitado na venda.
    @ManyToOne
    @JoinColumn(name = "id_produto")
    private Produto produto;

    // Nome do produto (no momento da venda) ou descrição do serviço.
    @Column(name = "descricao", length = 100)
    private String descricao;

    // Área de aplicação do serviço.
    @Column(name = "area", length = 100)
    private String area;

    @Column(name = "tipo_veiculo", length = 40)
    private String tipoVeiculo;

    @NotNull
    @Positive
    @Column(name = "quantidade", nullable = false)
    private Integer quantidade;

    @NotNull
    @PositiveOrZero
    @Column(name = "preco_unitario", nullable = false)
    private Double precoUnitario;

    @NotNull
    @PositiveOrZero
    @Column(name = "desconto", nullable = false)
    private Double desconto;

    @NotNull
    @PositiveOrZero
    @Column(name = "subtotal", nullable = false)
    private Double subtotal;

    public ItemVenda() {
    }

    // Registros antigos, sem tipo, são produtos.
    public String getTipoEfetivo() {
        if (tipo != null) return tipo;
        return produto != null ? TIPO_PRODUTO : TIPO_SERVICO;
    }

    public String getDescricaoEfetiva() {
        if (descricao != null && !descricao.isBlank()) return descricao;
        return produto != null ? produto.getNome() : "Serviço";
    }

    public Integer getIdItemVenda() { return idItemVenda; }
    public void setIdItemVenda(Integer idItemVenda) { this.idItemVenda = idItemVenda; }
    public Venda getVenda() { return venda; }
    public void setVenda(Venda venda) { this.venda = venda; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public Produto getProduto() { return produto; }
    public void setProduto(Produto produto) { this.produto = produto; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }
    public String getTipoVeiculo() { return tipoVeiculo; }
    public void setTipoVeiculo(String tipoVeiculo) { this.tipoVeiculo = tipoVeiculo; }
    public Integer getQuantidade() { return quantidade; }
    public void setQuantidade(Integer quantidade) { this.quantidade = quantidade; }
    public Double getPrecoUnitario() { return precoUnitario; }
    public void setPrecoUnitario(Double precoUnitario) { this.precoUnitario = precoUnitario; }
    public Double getDesconto() { return desconto; }
    public void setDesconto(Double desconto) { this.desconto = desconto; }
    public Double getSubtotal() { return subtotal; }
    public void setSubtotal(Double subtotal) { this.subtotal = subtotal; }
}
