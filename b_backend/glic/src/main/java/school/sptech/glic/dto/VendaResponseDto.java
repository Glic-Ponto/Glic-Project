package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import school.sptech.glic.entity.Venda;

import java.time.LocalDateTime;
import java.util.List;

public class VendaResponseDto {

    @Schema(description = "Identificador da venda ou do orçamento", example = "1")
    private Integer id;
    @Schema(description = "Status: FINALIZADA ou ORCAMENTO", example = "FINALIZADA")
    private String status;
    @Schema(description = "Status do pagamento: PAGO ou AGUARDANDO (nulo em orçamento)", example = "PAGO")
    private String statusPagamento;
    @Schema(description = "Data e hora da venda (ou da última alteração do orçamento)", example = "2026-10-27T09:30:00")
    private LocalDateTime data;
    @Schema(description = "Identificador do usuário que registrou", example = "1")
    private Integer usuarioId;
    @Schema(description = "Nome do usuário que registrou", example = "Cláudio Gestor")
    private String usuarioNome;
    private ClienteDto cliente;
    private VeiculoDto veiculo;
    @ArraySchema(schema = @Schema(description = "Item da venda"))
    private List<ItemVendaResponseDto> itens;
    @Schema(description = "Soma dos itens antes do desconto", example = "580.0")
    private Double subtotal;
    @Schema(description = "Desconto aplicado", example = "10.0")
    private Double desconto;
    @Schema(description = "Valor total da venda já com o desconto", example = "570.0")
    private Double valorTotal;
    private PagamentoDto pagamento;
    @Schema(description = "Observação", example = "Cliente volta na sexta")
    private String observacao;

    public VendaResponseDto() {
    }

    public VendaResponseDto(Venda venda) {
        this.id = venda.getIdVenda();
        this.status = venda.getStatusEfetivo();
        this.statusPagamento = venda.getStatusPagamentoEfetivo();
        this.data = venda.getDataVenda();
        this.usuarioId = venda.getUsuario() != null ? venda.getUsuario().getIdUsuario() : null;
        this.usuarioNome = venda.getUsuario() != null ? venda.getUsuario().getNome() : null;
        this.cliente = venda.getCliente() != null ? new ClienteDto(venda.getCliente()) : null;
        this.veiculo = venda.getVeiculo() != null ? new VeiculoDto(venda.getVeiculo()) : null;
        this.itens = venda.getItens().stream().map(ItemVendaResponseDto::new).toList();
        this.subtotal = venda.getSubtotal() != null
                ? venda.getSubtotal()
                : venda.getItens().stream().mapToDouble(i -> i.getSubtotal() != null ? i.getSubtotal() : 0.0).sum();
        this.desconto = venda.getDesconto();
        this.valorTotal = venda.getValorTotal();
        this.pagamento = PagamentoDto.de(venda);
        this.observacao = venda.getObservacao();
    }

    public Integer getId() { return id; }
    public String getStatus() { return status; }
    public String getStatusPagamento() { return statusPagamento; }
    public LocalDateTime getData() { return data; }
    public Integer getUsuarioId() { return usuarioId; }
    public String getUsuarioNome() { return usuarioNome; }
    public ClienteDto getCliente() { return cliente; }
    public VeiculoDto getVeiculo() { return veiculo; }
    public List<ItemVendaResponseDto> getItens() { return itens; }
    public Double getSubtotal() { return subtotal; }
    public Double getDesconto() { return desconto; }
    public Double getValorTotal() { return valorTotal; }
    public PagamentoDto getPagamento() { return pagamento; }
    public String getObservacao() { return observacao; }
}
