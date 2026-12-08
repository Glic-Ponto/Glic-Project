package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import school.sptech.glic.entity.Venda;

import java.time.LocalDateTime;

public class PagamentoDto {

    @Schema(description = "Forma de pagamento: PIX, CREDITO, DEBITO ou DINHEIRO", example = "PIX")
    @NotBlank(message = "Informe a forma de pagamento")
    private String forma;

    @Schema(description = "Quantidade de parcelas (somente crédito, de 1 a 12)", example = "1")
    @Min(value = 1, message = "As parcelas devem ser de 1 a 12")
    @Max(value = 12, message = "As parcelas devem ser de 1 a 12")
    private Integer parcelas;

    @Schema(description = "Valor de cada parcela", example = "570.0")
    @PositiveOrZero(message = "O valor da parcela não pode ser negativo")
    private Double valorParcela;

    @Schema(description = "Total cobrado do cliente (no crédito com juros é maior que o total da venda)", example = "570.0")
    @PositiveOrZero(message = "O total cobrado não pode ser negativo")
    private Double totalCobrado;

    @Schema(description = "Indica se o parcelamento tem juros", example = "false")
    private Boolean comJuros;

    @Schema(description = "Indica se o pagamento já foi recebido. Se falso, a venda fica aguardando pagamento", example = "true")
    private Boolean confirmado;

    @Schema(description = "Data em que o pagamento foi recebido (somente na resposta)", example = "2026-10-27T09:30:00")
    private LocalDateTime pagoEm;

    public PagamentoDto() {
    }

    public static PagamentoDto de(Venda venda) {
        if (venda.isOrcamento() || venda.getFormaPagamento() == null) return null;
        PagamentoDto dto = new PagamentoDto();
        dto.forma = venda.getFormaPagamento();
        dto.parcelas = venda.getParcelas() != null ? venda.getParcelas() : 1;
        dto.valorParcela = venda.getValorParcela() != null ? venda.getValorParcela() : venda.getValorTotal();
        dto.totalCobrado = venda.getTotalCobrado() != null ? venda.getTotalCobrado() : venda.getValorTotal();
        dto.comJuros = Boolean.TRUE.equals(venda.getComJuros());
        dto.confirmado = Venda.PAGAMENTO_PAGO.equals(venda.getStatusPagamentoEfetivo());
        dto.pagoEm = dto.confirmado ? (venda.getDataPagamento() != null ? venda.getDataPagamento() : venda.getDataVenda()) : null;
        return dto;
    }

    public String getForma() { return forma; }
    public void setForma(String forma) { this.forma = forma; }
    public Integer getParcelas() { return parcelas; }
    public void setParcelas(Integer parcelas) { this.parcelas = parcelas; }
    public Double getValorParcela() { return valorParcela; }
    public void setValorParcela(Double valorParcela) { this.valorParcela = valorParcela; }
    public Double getTotalCobrado() { return totalCobrado; }
    public void setTotalCobrado(Double totalCobrado) { this.totalCobrado = totalCobrado; }
    public Boolean getComJuros() { return comJuros; }
    public void setComJuros(Boolean comJuros) { this.comJuros = comJuros; }
    public Boolean getConfirmado() { return confirmado; }
    public void setConfirmado(Boolean confirmado) { this.confirmado = confirmado; }
    public LocalDateTime getPagoEm() { return pagoEm; }
    public void setPagoEm(LocalDateTime pagoEm) { this.pagoEm = pagoEm; }
}
