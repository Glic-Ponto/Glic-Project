package school.sptech.glic.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ajuste_estoque", uniqueConstraints = @UniqueConstraint(name = "uk_ajuste_chave", columnNames = "chave_operacao"))
public class AjusteEstoque {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_ajuste")
    private Integer id;
    @ManyToOne(optional = false) @JoinColumn(name = "id_produto", nullable = false)
    private Produto produto;
    @ManyToOne(optional = false) @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;
    @Column(name = "data_ajuste", nullable = false)
    private LocalDateTime data;
    @Column(name = "tipo", length = 20, nullable = false)
    private String tipo;
    @Column(name = "quantidade_anterior", nullable = false)
    private Integer quantidadeAnterior;
    @Column(name = "quantidade_nova", nullable = false)
    private Integer quantidadeNova;
    @Column(name = "motivo", length = 200, nullable = false)
    private String motivo;
    @Column(name = "chave_operacao", length = 36, nullable = false, unique = true)
    private String chaveOperacao;

    protected AjusteEstoque() {}
    public AjusteEstoque(Produto produto, Usuario usuario, LocalDateTime data, String tipo,
                         Integer quantidadeAnterior, Integer quantidadeNova, String motivo, String chaveOperacao) {
        this.produto = produto; this.usuario = usuario; this.data = data; this.tipo = tipo;
        this.quantidadeAnterior = quantidadeAnterior; this.quantidadeNova = quantidadeNova;
        this.motivo = motivo; this.chaveOperacao = chaveOperacao;
    }
    public Integer getId() { return id; }
    public Produto getProduto() { return produto; }
    public Usuario getUsuario() { return usuario; }
    public LocalDateTime getData() { return data; }
    public String getTipo() { return tipo; }
    public Integer getQuantidadeAnterior() { return quantidadeAnterior; }
    public Integer getQuantidadeNova() { return quantidadeNova; }
    public String getMotivo() { return motivo; }
    public String getChaveOperacao() { return chaveOperacao; }
}
