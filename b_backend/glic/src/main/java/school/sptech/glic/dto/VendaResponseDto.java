package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import school.sptech.glic.entity.Venda;

import java.time.LocalDateTime;
import java.util.List;

public class    VendaResponseDto {

    @Schema(description = "Identificador da venda", example = "1")
    private Integer id;

    @Schema(description = "Data e hora da venda", example = "2026-10-27T09:30:00")
    private LocalDateTime data;

    @Schema(description = "Valor total da venda já com o desconto aplicado", example = "570.0")
    private Double valorTotal;

    @Schema(description = "Desconto aplicado ao total da venda", example = "10.0")
    private Double desconto;

    @Schema(description = "Forma de pagamento: DINHEIRO, CARTAO, PIX ou CREDIARIO", example = "PIX")
    private String formaPagamento;

    @Schema(description = "Observação da venda", example = "Venda finalizada")
    private String observacao;

    @Schema(description = "Identificador do usuário que registrou a venda", example = "1")
    private Integer usuarioId;

    @Schema(description = "Nome do usuário que registrou a venda", example = "Cláudio Gestor")
    private String usuarioNome;

    @ArraySchema(schema = @Schema(description = "Item da venda"))
    private List<ItemVendaResponseDto> itens;
    private String codigo;
    private String status;
    private String clienteNome;
    private String clienteTelefone;
    private String veiculoModelo;
    private String veiculoTipo;
    private String veiculoAno;
    private String veiculoCor;
    private String veiculoPlaca;
    private Integer parcelas;
    private Boolean pagamentoConfirmado;
    private Double valorParcela;
    private Double totalCobrado;
    private Boolean pagamentoComJuros;
    private LocalDateTime dataPagamento;
    private Integer usuarioPagamentoId;
    private String usuarioPagamentoNome;

    public VendaResponseDto() {
    }

    public VendaResponseDto(Venda venda) {
        this.id = venda.getIdVenda();
        this.data = venda.getDataVenda();
        this.valorTotal = venda.getValorTotal();
        this.desconto = venda.getDesconto();
        this.formaPagamento = venda.getFormaPagamento();
        this.observacao = venda.getObservacao();
        this.usuarioId = venda.getUsuario() != null ? venda.getUsuario().getIdUsuario() : null;
        this.usuarioNome = venda.getVendedorNome() != null ? venda.getVendedorNome() : venda.getUsuario() != null ? venda.getUsuario().getNome() : null;
        this.itens = venda.getItens().stream().map(ItemVendaResponseDto::new).toList();
        this.codigo = venda.getCodigo();
        this.status = venda.getStatus();
        this.clienteNome = venda.getClienteNome();
        this.clienteTelefone = venda.getClienteTelefone();
        this.veiculoModelo = venda.getVeiculoModelo();
        this.veiculoTipo = venda.getVeiculoTipo();
        this.veiculoAno = venda.getVeiculoAno();
        this.veiculoCor = venda.getVeiculoCor();
        this.veiculoPlaca = venda.getVeiculoPlaca();
        this.parcelas = venda.getParcelas();
        this.pagamentoConfirmado = venda.getPagamentoConfirmado();
        this.valorParcela = venda.getValorParcela();
        this.totalCobrado = venda.getTotalCobrado();
        this.pagamentoComJuros = venda.getPagamentoComJuros();
        this.dataPagamento = venda.getDataPagamento();
        this.usuarioPagamentoId = venda.getUsuarioPagamento() == null ? null : venda.getUsuarioPagamento().getIdUsuario();
        this.usuarioPagamentoNome = venda.getUsuarioPagamento() == null ? null : venda.getUsuarioPagamento().getNome();
    }

    public Integer getId() { return id; }
    public LocalDateTime getData() { return data; }
    public Double getValorTotal() { return valorTotal; }
    public Double getDesconto() { return desconto; }
    public String getFormaPagamento() { return formaPagamento; }
    public String getObservacao() { return observacao; }
    public Integer getUsuarioId() { return usuarioId; }
    public String getUsuarioNome() { return usuarioNome; }
    public List<ItemVendaResponseDto> getItens() { return itens; }
    public String getCodigo() { return codigo; }
    public String getStatus() { return status; }
    public String getClienteNome() { return clienteNome; }
    public String getClienteTelefone() { return clienteTelefone; }
    public String getVeiculoModelo() { return veiculoModelo; }
    public String getVeiculoTipo() { return veiculoTipo; }
    public String getVeiculoAno() { return veiculoAno; }
    public String getVeiculoCor() { return veiculoCor; }
    public String getVeiculoPlaca() { return veiculoPlaca; }
    public Integer getParcelas() { return parcelas; }
    public Boolean getPagamentoConfirmado() { return pagamentoConfirmado; }
    public Double getValorParcela() { return valorParcela; }
    public Double getTotalCobrado() { return totalCobrado; }
    public Boolean getPagamentoComJuros() { return pagamentoComJuros; }
    public LocalDateTime getDataPagamento() { return dataPagamento; }
    public Integer getUsuarioPagamentoId() { return usuarioPagamentoId; }
    public String getUsuarioPagamentoNome() { return usuarioPagamentoNome; }
}
