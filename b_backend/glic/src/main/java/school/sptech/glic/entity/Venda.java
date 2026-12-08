package school.sptech.glic.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "venda")
public class Venda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_venda")
    private Integer idVenda;

    @ManyToOne
    @JoinColumn(name = "id_usuario")
    private Usuario usuario;

    @NotNull
    @Column(name = "data_venda", nullable = false)
    private LocalDateTime dataVenda;

    @NotNull
    @PositiveOrZero
    @Column(name = "valor_total", nullable = false, columnDefinition = "decimal(10,2)")
    private Double valorTotal;

    @NotNull
    @PositiveOrZero
    @Column(name = "desconto", nullable = false, columnDefinition = "decimal(10,2)")
    private Double desconto;

    @Column(name = "forma_pagamento", length = 30)
    private String formaPagamento; // DINHEIRO, CARTAO, PIX, CREDIARIO

    @Column(name = "observacao", length = 300)
    private String observacao;

    @Column(name = "codigo", length = 36, unique = true)
    private String codigo;
    @Column(name = "vendedor_nome", length = 100)
    private String vendedorNome;
    @Column(name = "status", length = 30)
    private String status;
    @Column(name = "cliente_nome", length = 80)
    private String clienteNome;
    @Column(name = "cliente_telefone", length = 20)
    private String clienteTelefone;
    @Column(name = "veiculo_modelo", length = 80)
    private String veiculoModelo;
    @Column(name = "veiculo_tipo", length = 40)
    private String veiculoTipo;
    @Column(name = "veiculo_ano", length = 4)
    private String veiculoAno;
    @Column(name = "veiculo_cor", length = 30)
    private String veiculoCor;
    @Column(name = "veiculo_placa", length = 8)
    private String veiculoPlaca;
    @Column(name = "parcelas")
    private Integer parcelas;
    @Column(name = "pagamento_confirmado")
    private Boolean pagamentoConfirmado;
    @Column(name = "valor_parcela", columnDefinition = "decimal(10,2)")
    private Double valorParcela;
    @Column(name = "total_cobrado", columnDefinition = "decimal(10,2)")
    private Double totalCobrado;
    @Column(name = "pagamento_com_juros")
    private Boolean pagamentoComJuros;
    @Column(name = "data_pagamento")
    private LocalDateTime dataPagamento;
    @ManyToOne
    @JoinColumn(name = "id_usuario_pagamento")
    private Usuario usuarioPagamento;

    @OneToMany(mappedBy = "venda", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JsonManagedReference
    private List<ItemVenda> itens = new ArrayList<>();

    public Venda() {
    }

    public void adicionarItem(ItemVenda item) {
        item.setVenda(this);
        this.itens.add(item);
    }

    public Integer getIdVenda() {
        return idVenda;
    }

    public void setIdVenda(Integer idVenda) {
        this.idVenda = idVenda;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public LocalDateTime getDataVenda() {
        return dataVenda;
    }

    public void setDataVenda(LocalDateTime dataVenda) {
        this.dataVenda = dataVenda;
    }

    public Double getValorTotal() {
        return valorTotal;
    }

    public void setValorTotal(Double valorTotal) {
        this.valorTotal = valorTotal;
    }

    public Double getDesconto() {
        return desconto;
    }

    public void setDesconto(Double desconto) {
        this.desconto = desconto;
    }

    public String getFormaPagamento() {
        return formaPagamento;
    }

    public void setFormaPagamento(String formaPagamento) {
        this.formaPagamento = formaPagamento;
    }

    public String getObservacao() {
        return observacao;
    }

    public void setObservacao(String observacao) {
        this.observacao = observacao;
    }

    public List<ItemVenda> getItens() {
        return itens;
    }

    public void setItens(List<ItemVenda> itens) {
        this.itens = itens;
    }

    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }
    public String getVendedorNome() { return vendedorNome; }
    public void setVendedorNome(String vendedorNome) { this.vendedorNome = vendedorNome; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getClienteNome() { return clienteNome; }
    public void setClienteNome(String clienteNome) { this.clienteNome = clienteNome; }
    public String getClienteTelefone() { return clienteTelefone; }
    public void setClienteTelefone(String clienteTelefone) { this.clienteTelefone = clienteTelefone; }
    public String getVeiculoModelo() { return veiculoModelo; }
    public void setVeiculoModelo(String veiculoModelo) { this.veiculoModelo = veiculoModelo; }
    public String getVeiculoTipo() { return veiculoTipo; }
    public void setVeiculoTipo(String veiculoTipo) { this.veiculoTipo = veiculoTipo; }
    public String getVeiculoAno() { return veiculoAno; }
    public void setVeiculoAno(String veiculoAno) { this.veiculoAno = veiculoAno; }
    public String getVeiculoCor() { return veiculoCor; }
    public void setVeiculoCor(String veiculoCor) { this.veiculoCor = veiculoCor; }
    public String getVeiculoPlaca() { return veiculoPlaca; }
    public void setVeiculoPlaca(String veiculoPlaca) { this.veiculoPlaca = veiculoPlaca; }
    public Integer getParcelas() { return parcelas; }
    public void setParcelas(Integer parcelas) { this.parcelas = parcelas; }
    public Boolean getPagamentoConfirmado() { return pagamentoConfirmado; }
    public void setPagamentoConfirmado(Boolean pagamentoConfirmado) { this.pagamentoConfirmado = pagamentoConfirmado; }
    public Double getValorParcela() { return valorParcela; }
    public void setValorParcela(Double valorParcela) { this.valorParcela = valorParcela; }
    public Double getTotalCobrado() { return totalCobrado; }
    public void setTotalCobrado(Double totalCobrado) { this.totalCobrado = totalCobrado; }
    public Boolean getPagamentoComJuros() { return pagamentoComJuros; }
    public void setPagamentoComJuros(Boolean pagamentoComJuros) { this.pagamentoComJuros = pagamentoComJuros; }
    public LocalDateTime getDataPagamento() { return dataPagamento; }
    public void setDataPagamento(LocalDateTime dataPagamento) { this.dataPagamento = dataPagamento; }
    public Usuario getUsuarioPagamento() { return usuarioPagamento; }
    public void setUsuarioPagamento(Usuario usuarioPagamento) { this.usuarioPagamento = usuarioPagamento; }
}
