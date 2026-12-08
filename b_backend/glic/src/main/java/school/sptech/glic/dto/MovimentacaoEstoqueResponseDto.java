package school.sptech.glic.dto;

import java.time.LocalDateTime;
import school.sptech.glic.entity.*;

public class MovimentacaoEstoqueResponseDto {
    private Integer id;
    private String tipo;
    private Integer produtoId;
    private String produtoNome;
    private Integer quantidade;
    private Integer saldoAnterior;
    private Integer saldoPosterior;
    private LocalDateTime data;
    private Integer usuarioId;
    private String usuarioNome;
    private Integer vendaId;
    private String codigoVenda;
    private String motivo;

    public MovimentacaoEstoqueResponseDto(EntradaEstoque entrada) {
        id = entrada.getIdEntrada(); tipo = "ENTRADA"; produtoId = entrada.getProduto().getIdProduto();
        produtoNome = entrada.getProduto().getNome(); quantidade = entrada.getQuantidade(); data = entrada.getDataEntrada();
        if (entrada.getUsuario() != null) { usuarioId = entrada.getUsuario().getIdUsuario(); usuarioNome = entrada.getUsuario().getNome(); }
        motivo = entrada.getObservacao();
    }
    public MovimentacaoEstoqueResponseDto(SaidaEstoque saida) {
        id = saida.getId(); tipo = "SAIDA"; produtoId = saida.getProduto().getIdProduto();
        produtoNome = saida.getProduto().getNome(); quantidade = -saida.getQuantidade(); data = saida.getData();
        usuarioId = saida.getUsuario().getIdUsuario(); usuarioNome = saida.getUsuario().getNome();
        vendaId = saida.getVenda().getIdVenda(); codigoVenda = saida.getVenda().getCodigo();
    }
    public MovimentacaoEstoqueResponseDto(AjusteEstoque ajuste) {
        id = ajuste.getId(); tipo = ajuste.getTipo(); produtoId = ajuste.getProduto().getIdProduto();
        produtoNome = ajuste.getProduto().getNome(); saldoAnterior = ajuste.getQuantidadeAnterior();
        saldoPosterior = ajuste.getQuantidadeNova(); quantidade = saldoPosterior - saldoAnterior; data = ajuste.getData();
        usuarioId = ajuste.getUsuario().getIdUsuario(); usuarioNome = ajuste.getUsuario().getNome(); motivo = ajuste.getMotivo();
    }
    public Integer getId() { return id; }
    public String getTipo() { return tipo; }
    public Integer getProdutoId() { return produtoId; }
    public String getProdutoNome() { return produtoNome; }
    public Integer getQuantidade() { return quantidade; }
    public Integer getSaldoAnterior() { return saldoAnterior; }
    public Integer getSaldoPosterior() { return saldoPosterior; }
    public LocalDateTime getData() { return data; }
    public Integer getUsuarioId() { return usuarioId; }
    public String getUsuarioNome() { return usuarioNome; }
    public Integer getVendaId() { return vendaId; }
    public String getCodigoVenda() { return codigoVenda; }
    public String getMotivo() { return motivo; }
}
