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

    public static final String STATUS_FINALIZADA = "FINALIZADA";
    public static final String STATUS_ORCAMENTO = "ORCAMENTO";
    public static final String PAGAMENTO_PAGO = "PAGO";
    public static final String PAGAMENTO_AGUARDANDO = "AGUARDANDO";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_venda")
    private Integer idVenda;

    @ManyToOne
    @JoinColumn(name = "id_usuario")
    private Usuario usuario;

    @ManyToOne
    @JoinColumn(name = "id_cliente")
    private Cliente cliente;

    @ManyToOne
    @JoinColumn(name = "id_veiculo")
    private Veiculo veiculo;

    // Identificador enviado pela tela para não gravar a mesma venda duas vezes.
    @Column(name = "codigo_operacao", length = 64, unique = true)
    private String codigoOperacao;

    @Column(name = "status", length = 20)
    private String status; // FINALIZADA, ORCAMENTO

    @NotNull
    @Column(name = "data_venda", nullable = false)
    private LocalDateTime dataVenda;

    @PositiveOrZero
    @Column(name = "subtotal")
    private Double subtotal;

    @NotNull
    @PositiveOrZero
    @Column(name = "valor_total", nullable = false)
    private Double valorTotal;

    @NotNull
    @PositiveOrZero
    @Column(name = "desconto", nullable = false)
    private Double desconto;

    @Column(name = "forma_pagamento", length = 30)
    private String formaPagamento; // PIX, CREDITO, DEBITO, DINHEIRO

    @Column(name = "status_pagamento", length = 20)
    private String statusPagamento; // PAGO, AGUARDANDO (nulo em orçamentos)

    @Column(name = "data_pagamento")
    private LocalDateTime dataPagamento;

    @Column(name = "parcelas")
    private Integer parcelas;

    @Column(name = "valor_parcela")
    private Double valorParcela;

    // Total cobrado do cliente (no crédito parcelado com juros é maior que o valor da venda).
    @Column(name = "total_cobrado")
    private Double totalCobrado;

    @Column(name = "com_juros")
    private Boolean comJuros;

    @Column(name = "observacao", length = 300)
    private String observacao;

    @OneToMany(mappedBy = "venda", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JsonManagedReference
    private List<ItemVenda> itens = new ArrayList<>();

    public Venda() {
    }

    public void adicionarItem(ItemVenda item) {
        item.setVenda(this);
        this.itens.add(item);
    }

    public boolean isOrcamento() {
        return STATUS_ORCAMENTO.equals(status);
    }

    // Registros antigos, sem status, são vendas finalizadas e pagas.
    public String getStatusEfetivo() {
        return status == null ? STATUS_FINALIZADA : status;
    }

    public String getStatusPagamentoEfetivo() {
        if (isOrcamento()) return null;
        return statusPagamento == null ? PAGAMENTO_PAGO : statusPagamento;
    }

    public Integer getIdVenda() { return idVenda; }
    public void setIdVenda(Integer idVenda) { this.idVenda = idVenda; }
    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public Cliente getCliente() { return cliente; }
    public void setCliente(Cliente cliente) { this.cliente = cliente; }
    public Veiculo getVeiculo() { return veiculo; }
    public void setVeiculo(Veiculo veiculo) { this.veiculo = veiculo; }
    public String getCodigoOperacao() { return codigoOperacao; }
    public void setCodigoOperacao(String codigoOperacao) { this.codigoOperacao = codigoOperacao; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getDataVenda() { return dataVenda; }
    public void setDataVenda(LocalDateTime dataVenda) { this.dataVenda = dataVenda; }
    public Double getSubtotal() { return subtotal; }
    public void setSubtotal(Double subtotal) { this.subtotal = subtotal; }
    public Double getValorTotal() { return valorTotal; }
    public void setValorTotal(Double valorTotal) { this.valorTotal = valorTotal; }
    public Double getDesconto() { return desconto; }
    public void setDesconto(Double desconto) { this.desconto = desconto; }
    public String getFormaPagamento() { return formaPagamento; }
    public void setFormaPagamento(String formaPagamento) { this.formaPagamento = formaPagamento; }
    public String getStatusPagamento() { return statusPagamento; }
    public void setStatusPagamento(String statusPagamento) { this.statusPagamento = statusPagamento; }
    public LocalDateTime getDataPagamento() { return dataPagamento; }
    public void setDataPagamento(LocalDateTime dataPagamento) { this.dataPagamento = dataPagamento; }
    public Integer getParcelas() { return parcelas; }
    public void setParcelas(Integer parcelas) { this.parcelas = parcelas; }
    public Double getValorParcela() { return valorParcela; }
    public void setValorParcela(Double valorParcela) { this.valorParcela = valorParcela; }
    public Double getTotalCobrado() { return totalCobrado; }
    public void setTotalCobrado(Double totalCobrado) { this.totalCobrado = totalCobrado; }
    public Boolean getComJuros() { return comJuros; }
    public void setComJuros(Boolean comJuros) { this.comJuros = comJuros; }
    public String getObservacao() { return observacao; }
    public void setObservacao(String observacao) { this.observacao = observacao; }
    public List<ItemVenda> getItens() { return itens; }
    public void setItens(List<ItemVenda> itens) { this.itens = itens; }
}
