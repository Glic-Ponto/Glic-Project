package school.sptech.glic.dto;

import school.sptech.glic.entity.Servico;

public class ServicoResponseDto {
    private Integer id;
    private String nome;
    private String categoria;
    private Double preco;
    private String descricao;
    public ServicoResponseDto() { }
    public ServicoResponseDto(Servico servico) { id = servico.getIdServico(); nome = servico.getNome(); categoria = servico.getCategoria(); preco = servico.getPreco(); descricao = servico.getDescricao(); }
    public Integer getId() { return id; }
    public String getNome() { return nome; }
    public String getCategoria() { return categoria; }
    public Double getPreco() { return preco; }
    public String getDescricao() { return descricao; }
}
