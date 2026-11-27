package school.sptech.glic.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

@Entity
@Table(name = "servico")
public class Servico {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "id_servico")
    private Integer idServico;
    @NotBlank @Column(nullable = false, length = 120) private String nome;
    @NotBlank @Column(nullable = false, length = 60) private String categoria;
    @NotNull @PositiveOrZero @Column(nullable = false) private Double preco;
    @Column(length = 180) private String descricao;
    @NotNull @Column(nullable = false) private Boolean ativo = true;

    public Servico() { }
    public Servico(String nome, String categoria, double preco, String descricao) { this.nome = nome; this.categoria = categoria; this.preco = preco; this.descricao = descricao; this.ativo = true; }
    public Integer getIdServico() { return idServico; }
    public String getNome() { return nome; }
    public String getCategoria() { return categoria; }
    public Double getPreco() { return preco; }
    public String getDescricao() { return descricao; }
    public Boolean getAtivo() { return ativo; }
}
