package school.sptech.glic.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.CategoriaValorDto;
import school.sptech.glic.dto.DashboardResumoResponseDto;
import school.sptech.glic.dto.IntervaloDashboardDto;
import school.sptech.glic.dto.PontoGraficoDto;
import school.sptech.glic.dto.ServicoRankingDto;
import school.sptech.glic.service.DashboardService;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DashboardController.class)
@DisplayName("DashboardController - Testes da Camada Web/REST da Dashboard")
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DashboardService dashboardService;

    @Test
    @DisplayName("GET /dashboard/resumo sem parâmetros deve usar período padrão 'hoje' e retornar 200 com payload completo")
    void deveRetornarResumoComPeriodoPadraoHoje() throws Exception {
        // Arrange
        DashboardResumoResponseDto resumo = criarResumoExemplo(true);
        when(dashboardService.obterResumo("hoje", null, null)).thenReturn(resumo);

        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intervalo.porHora").value(true))
                .andExpect(jsonPath("$.faturamento").value(1590.0))
                .andExpect(jsonPath("$.vendas").value(2))
                .andExpect(jsonPath("$.ticketMedio").value(795.0))
                .andExpect(jsonPath("$.descontos").value(50.0))
                .andExpect(jsonPath("$.receitas").value(1590.0))
                .andExpect(jsonPath("$.despesas").value(320.0))
                .andExpect(jsonPath("$.resultado").value(1270.0))
                .andExpect(jsonPath("$.faturamentoPorDia[0].nome").value("09:00"))
                .andExpect(jsonPath("$.faturamentoPorDia[0].valor").value(580.0))
                .andExpect(jsonPath("$.faturamentoPorCategoria[0].nome").value("Películas"))
                .andExpect(jsonPath("$.faturamentoPorCategoria[0].valor").value(540.0))
                .andExpect(jsonPath("$.servicosMaisVendidos[0].id").value("Instalação de insulfilm-0"))
                .andExpect(jsonPath("$.servicosMaisVendidos[0].nome").value("Instalação de insulfilm"))
                .andExpect(jsonPath("$.servicosMaisVendidos[0].quantidade").value(3));

        verify(dashboardService).obterResumo("hoje", null, null);
    }

    @Test
    @DisplayName("GET /dashboard/resumo?periodo=7dias deve repassar o período '7dias' e retornar 200")
    void deveRetornarResumoParaPeriodo7Dias() throws Exception {
        // Arrange
        DashboardResumoResponseDto resumo = criarResumoExemplo(false);
        when(dashboardService.obterResumo("7dias", null, null)).thenReturn(resumo);

        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo").param("periodo", "7dias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intervalo.porHora").value(false))
                .andExpect(jsonPath("$.faturamento").value(1590.0));

        verify(dashboardService).obterResumo("7dias", null, null);
    }

    @Test
    @DisplayName("GET /dashboard/resumo?periodo=30dias deve repassar o período '30dias' e retornar 200")
    void deveRetornarResumoParaPeriodo30Dias() throws Exception {
        // Arrange
        DashboardResumoResponseDto resumo = criarResumoExemplo(false);
        when(dashboardService.obterResumo("30dias", null, null)).thenReturn(resumo);

        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo").param("periodo", "30dias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vendas").value(2));

        verify(dashboardService).obterResumo("30dias", null, null);
    }

    @Test
    @DisplayName("GET /dashboard/resumo com período personalizado válido deve converter datas ISO e retornar 200")
    void deveRetornarResumoParaPeriodoPersonalizadoValido() throws Exception {
        // Arrange
        LocalDate inicio = LocalDate.of(2026, 10, 1);
        LocalDate fim = LocalDate.of(2026, 10, 27);
        DashboardResumoResponseDto resumo = criarResumoExemplo(false);
        when(dashboardService.obterResumo("personalizado", inicio, fim)).thenReturn(resumo);

        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo")
                        .param("periodo", "personalizado")
                        .param("inicio", "2026-10-01")
                        .param("fim", "2026-10-27"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resultado").value(1270.0));

        verify(dashboardService).obterResumo("personalizado", inicio, fim);
    }

    @Test
    @DisplayName("GET /dashboard/resumo com período personalizado inválido deve retornar 400 Bad Request")
    void deveRetornar400QuandoPeriodoPersonalizadoInvalido() throws Exception {
        // Arrange
        LocalDate inicio = LocalDate.of(2026, 10, 27);
        LocalDate fim = LocalDate.of(2026, 10, 1);
        when(dashboardService.obterResumo("personalizado", inicio, fim))
                .thenThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um período personalizado válido."));

        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo")
                        .param("periodo", "personalizado")
                        .param("inicio", "2026-10-27")
                        .param("fim", "2026-10-01"))
                .andExpect(status().isBadRequest());

        verify(dashboardService).obterResumo("personalizado", inicio, fim);
    }

    @Test
    @DisplayName("GET /dashboard/resumo com formato de data inválido deve retornar 400 Bad Request sem acionar o service")
    void deveRetornar400QuandoFormatoDataInvalido() throws Exception {
        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo")
                        .param("periodo", "personalizado")
                        .param("inicio", "27/10/2026")
                        .param("fim", "2026-10-27"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(dashboardService);
    }

    @Test
    @DisplayName("GET /dashboard/resumo com período personalizado sem data final deve propagar 400 Bad Request")
    void deveRetornar400QuandoPeriodoPersonalizadoSemDataFim() throws Exception {
        // Arrange
        LocalDate inicio = LocalDate.of(2026, 10, 1);
        when(dashboardService.obterResumo("personalizado", inicio, null))
                .thenThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um período personalizado válido."));

        // Act & Assert
        mockMvc.perform(get("/dashboard/resumo")
                        .param("periodo", "personalizado")
                        .param("inicio", "2026-10-01"))
                .andExpect(status().isBadRequest());

        verify(dashboardService).obterResumo("personalizado", inicio, null);
    }

    private DashboardResumoResponseDto criarResumoExemplo(boolean porHora) {
        IntervaloDashboardDto intervalo = new IntervaloDashboardDto(
                LocalDateTime.of(2026, 10, 27, 0, 0, 0),
                LocalDateTime.of(2026, 10, 27, 23, 59, 59),
                porHora
        );

        DashboardResumoResponseDto dto = new DashboardResumoResponseDto();
        dto.setIntervalo(intervalo);
        dto.setFaturamento(1590.0);
        dto.setVendas(2);
        dto.setTicketMedio(795.0);
        dto.setDescontos(50.0);
        dto.setReceitas(1590.0);
        dto.setDespesas(320.0);
        dto.setResultado(1270.0);
        dto.setFaturamentoPorDia(List.of(
                new PontoGraficoDto("09:00", "2026-10-27 09:00", 580.0, "2026-10-27")
        ));
        dto.setFaturamentoPorCategoria(List.of(
                new CategoriaValorDto("Películas", 540.0)
        ));
        dto.setServicosMaisVendidos(List.of(
                new ServicoRankingDto("Instalação de insulfilm-0", "Instalação de insulfilm", 3)
        ));
        return dto;
    }
}
