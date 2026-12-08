package school.sptech.glic.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "saida_estoque", uniqueConstraints = @UniqueConstraint(name = "uk_saida_item", columnNames = "id_item_venda"))
public class SaidaEstoque {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_saida")
    private Integer id;
    @ManyToOne(optional = false) @JoinColumn(name = "id_venda", nullable = false)
    private Venda venda;
    @ManyToOne(optional = false) @JoinColumn(name = "id_item_venda", nullable = false)
    private ItemVenda item;
    @ManyToOne(optional = false) @JoinColumn(name = "id_produto", nullable = false)
    private Produto produto;
    @ManyToOne(optional = false) @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;
    @Column(name = "data_saida", nullable = false)
    private LocalDateTime data;
    @Column(name = "quantidade", nullable = false)
    private Integer quantidade;
    protected SaidaEstoque() {}
    public SaidaEstoque(Venda venda, ItemVenda item, Produto produto, Usuario usuario, LocalDateTime data, Integer quantidade) {
        this.venda = venda; this.item = item; this.produto = produto; this.usuario = usuario; this.data = data; this.quantidade = quantidade;
    }
    public Integer getId() { return id; }
    public Venda getVenda() { return venda; }
    public Produto getProduto() { return produto; }
    public Usuario getUsuario() { return usuario; }
    public LocalDateTime getData() { return data; }
    public Integer getQuantidade() { return quantidade; }
}
