package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

// Usado para registrar venda (POST /vendas) e para salvar orçamento (POST/PUT /vendas/orcamentos).
public class VendaRequestDto {

    @Schema(description = "Identificador único da operação gerado pela tela; evita gravar a mesma venda duas vezes", example = "7f1c2a9e-1b2c-4d5e-8f90-123456789abc")
    @Size(max = 64, message = "O código da operação deve ter no máximo 64 caracteres")
    private String codigoOperacao;

    @Schema(description = "Identificador do usuário que está registrando", example = "1")
    @NotNull(message = "Informe o usuário que está registrando")
    private Integer usuarioId;

    @Schema(description = "Orçamento que está sendo transformado em venda (opcional)", example = "5")
    private Integer orcamentoId;

    @Valid
    private ClienteDto cliente;

    @Valid
    private VeiculoDto veiculo;

    @ArraySchema(schema = @Schema(description = "Item da venda"), minItems = 1)
    @NotEmpty(message = "Adicione ao menos um produto ou serviço")
    @Valid
    private List<ItemVendaRequestDto> itens;

    @Schema(description = "Desconto aplicado ao total. Não pode ser maior que o subtotal", example = "10.0")
    @PositiveOrZero(message = "O desconto não pode ser negativo")
    private Double desconto;

    @Schema(description = "Pagamento (obrigatório para venda; ignorado no orçamento)")
    @Valid
    private PagamentoDto pagamento;

    @Schema(description = "Observação", example = "Cliente volta na sexta")
    @Size(max = 300, message = "A observação deve ter no máximo 300 caracteres")
    private String observacao;

    public VendaRequestDto() {
    }

    public String getCodigoOperacao() { return codigoOperacao; }
    public void setCodigoOperacao(String codigoOperacao) { this.codigoOperacao = codigoOperacao; }
    public Integer getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Integer usuarioId) { this.usuarioId = usuarioId; }
    public Integer getOrcamentoId() { return orcamentoId; }
    public void setOrcamentoId(Integer orcamentoId) { this.orcamentoId = orcamentoId; }
    public ClienteDto getCliente() { return cliente; }
    public void setCliente(ClienteDto cliente) { this.cliente = cliente; }
    public VeiculoDto getVeiculo() { return veiculo; }
    public void setVeiculo(VeiculoDto veiculo) { this.veiculo = veiculo; }
    public List<ItemVendaRequestDto> getItens() { return itens; }
    public void setItens(List<ItemVendaRequestDto> itens) { this.itens = itens; }
    public Double getDesconto() { return desconto; }
    public void setDesconto(Double desconto) { this.desconto = desconto; }
    public PagamentoDto getPagamento() { return pagamento; }
    public void setPagamento(PagamentoDto pagamento) { this.pagamento = pagamento; }
    public String getObservacao() { return observacao; }
    public void setObservacao(String observacao) { this.observacao = observacao; }
}
