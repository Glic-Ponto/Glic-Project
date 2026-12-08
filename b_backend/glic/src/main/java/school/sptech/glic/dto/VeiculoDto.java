package school.sptech.glic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import school.sptech.glic.entity.Veiculo;

public class VeiculoDto {

    @Schema(description = "Identificador do veículo (somente na resposta)", example = "1")
    private Integer id;

    @Schema(description = "Modelo do veículo", example = "Onix")
    @Size(max = 80, message = "O modelo deve ter no máximo 80 caracteres")
    private String modelo;

    @Schema(description = "Tipo do veículo", example = "Hatch")
    @Size(max = 40, message = "O tipo de veículo deve ter no máximo 40 caracteres")
    private String tipo;

    @Schema(description = "Placa do veículo", example = "ABC1D23")
    @Size(max = 8, message = "A placa deve ter no máximo 8 caracteres")
    private String placa;

    @Schema(description = "Ano do veículo", example = "2020")
    @Size(max = 4, message = "O ano deve ter no máximo 4 caracteres")
    private String ano;

    @Schema(description = "Cor do veículo", example = "Prata")
    @Size(max = 30, message = "A cor deve ter no máximo 30 caracteres")
    private String cor;

    public VeiculoDto() {
    }

    public VeiculoDto(Veiculo veiculo) {
        this.id = veiculo.getIdVeiculo();
        this.modelo = veiculo.getModelo();
        this.tipo = veiculo.getTipo();
        this.placa = veiculo.getPlaca();
        this.ano = veiculo.getAno();
        this.cor = veiculo.getCor();
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getModelo() { return modelo; }
    public void setModelo(String modelo) { this.modelo = modelo; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getPlaca() { return placa; }
    public void setPlaca(String placa) { this.placa = placa; }
    public String getAno() { return ano; }
    public void setAno(String ano) { this.ano = ano; }
    public String getCor() { return cor; }
    public void setCor(String cor) { this.cor = cor; }
}
