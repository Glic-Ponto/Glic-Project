package school.sptech.glic.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "movimentacao_estoque")
public class MovimentacaoEstoque {

    public static final String SAIDA_VENDA = "SAIDA_VENDA";
    public static final String ENTRADA = "ENTRADA";
    public static final String AJUSTE = "AJUSTE";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_movimentacao_estoque")
    private Integer idMovimentacaoEstoque;

    @ManyToOne
    @JoinColumn(name = "id_produto", nullable = false)
    private Produto produto;

    @ManyToOne
    @JoinColumn(name = "id_venda")
    private Venda venda;

    @Column(name = "tipo", length = 20, nullable = false)
    private String tipo; // SAIDA_VENDA, ENTRADA, AJUSTE

    // Positiva para entrada, negativa para saída.
    @Column(name = "quantidade", nullable = false)
    private Integer quantidade;

    @Column(name = "data_movimentacao", nullable = false)
    private LocalDateTime dataMovimentacao;

    @Column(name = "observacao", length = 200)
    private String observacao;

    public MovimentacaoEstoque() {
    }

    public MovimentacaoEstoque(Produto produto, Venda venda, String tipo, Integer quantidade, LocalDateTime dataMovimentacao, String observacao) {
        this.produto = produto;
        this.venda = venda;
        this.tipo = tipo;
        this.quantidade = quantidade;
        this.dataMovimentacao = dataMovimentacao;
        this.observacao = observacao;
    }

    public Integer getIdMovimentacaoEstoque() { return idMovimentacaoEstoque; }
    public Produto getProduto() { return produto; }
    public Venda getVenda() { return venda; }
    public String getTipo() { return tipo; }
    public Integer getQuantidade() { return quantidade; }
    public LocalDateTime getDataMovimentacao() { return dataMovimentacao; }
    public String getObservacao() { return observacao; }
}
