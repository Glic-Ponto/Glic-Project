package school.sptech.glic.dto;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Dashboard DTOs - Testes Unitários de Encapsulamento e Construtores")
class DashboardDtosTest {

    @Test
    @DisplayName("IntervaloDashboardDto deve inicializar e atualizar corretamente inicio, fim e porHora")
    void deveTestarIntervaloDashboardDto() {
        // Arrange
        LocalDateTime inicio = LocalDateTime.of(2026, 10, 1, 0, 0, 0);
        LocalDateTime fim = LocalDateTime.of(2026, 10, 7, 23, 59, 59);

        // Act
        IntervaloDashboardDto viaConstrutor = new IntervaloDashboardDto(inicio, fim, false);
        IntervaloDashboardDto viaSetters = new IntervaloDashboardDto();
        viaSetters.setInicio(inicio);
        viaSetters.setFim(fim);
        viaSetters.setPorHora(true);

        // Assert
        assertEquals(inicio, viaConstrutor.getInicio());
        assertEquals(fim, viaConstrutor.getFim());
        assertFalse(viaConstrutor.isPorHora());

        assertEquals(inicio, viaSetters.getInicio());
        assertEquals(fim, viaSetters.getFim());
        assertTrue(viaSetters.isPorHora());
    }

    @Test
    @DisplayName("PontoGraficoDto deve inicializar e atualizar corretamente nome, rotuloCompleto, valor e chave")
    void deveTestarPontoGraficoDto() {
        // Act
        PontoGraficoDto viaConstrutor = new PontoGraficoDto("27/10", "terça-feira, 27 de outubro de 2026", 890.0, "2026-10-27");
        PontoGraficoDto viaSetters = new PontoGraficoDto();
        viaSetters.setNome("09:00");
        viaSetters.setRotuloCompleto("2026-10-27 09:00");
        viaSetters.setValor(450.5);
        viaSetters.setChave("2026-10-27");

        // Assert
        assertEquals("27/10", viaConstrutor.getNome());
        assertEquals("terça-feira, 27 de outubro de 2026", viaConstrutor.getRotuloCompleto());
        assertEquals(890.0, viaConstrutor.getValor());
        assertEquals("2026-10-27", viaConstrutor.getChave());

        assertEquals("09:00", viaSetters.getNome());
        assertEquals("2026-10-27 09:00", viaSetters.getRotuloCompleto());
        assertEquals(450.5, viaSetters.getValor());
        assertEquals("2026-10-27", viaSetters.getChave());
    }

    @Test
    @DisplayName("CategoriaValorDto deve inicializar e atualizar corretamente nome e valor")
    void deveTestarCategoriaValorDto() {
        // Act
        CategoriaValorDto viaConstrutor = new CategoriaValorDto("Películas", 540.0);
        CategoriaValorDto viaSetters = new CategoriaValorDto();
        viaSetters.setNome("Multimídia");
        viaSetters.setValor(1780.0);

        // Assert
        assertEquals("Películas", viaConstrutor.getNome());
        assertEquals(540.0, viaConstrutor.getValor());

        assertEquals("Multimídia", viaSetters.getNome());
        assertEquals(1780.0, viaSetters.getValor());
    }

    @Test
    @DisplayName("ServicoRankingDto deve inicializar e atualizar corretamente id, nome e quantidade")
    void deveTestarServicoRankingDto() {
        // Act
        ServicoRankingDto viaConstrutor = new ServicoRankingDto("Instalação de multimídia-0", "Instalação de multimídia", 3);
        ServicoRankingDto viaSetters = new ServicoRankingDto();
        viaSetters.setId("Instalação de insulfilm-1");
        viaSetters.setNome("Instalação de insulfilm");
        viaSetters.setQuantidade(5);

        // Assert
        assertEquals("Instalação de multimídia-0", viaConstrutor.getId());
        assertEquals("Instalação de multimídia", viaConstrutor.getNome());
        assertEquals(3, viaConstrutor.getQuantidade());

        assertEquals("Instalação de insulfilm-1", viaSetters.getId());
        assertEquals("Instalação de insulfilm", viaSetters.getNome());
        assertEquals(5, viaSetters.getQuantidade());
    }

    @Test
    @DisplayName("DashboardResumoResponseDto deve armazenar e retornar corretamente todos os indicadores e listas")
    void deveTestarDashboardResumoResponseDto() {
        // Arrange
        IntervaloDashboardDto intervalo = new IntervaloDashboardDto(
                LocalDateTime.of(2026, 10, 27, 0, 0),
                LocalDateTime.of(2026, 10, 27, 23, 59, 59),
                true
        );
        List<PontoGraficoDto> pontos = List.of(new PontoGraficoDto("10:00", "2026-10-27 10:00", 300.0, "2026-10-27"));
        List<CategoriaValorDto> categorias = List.of(new CategoriaValorDto("Películas", 300.0));
        List<ServicoRankingDto> ranking = List.of(new ServicoRankingDto("Insulfilm-0", "Insulfilm", 2));

        // Act
        DashboardResumoResponseDto resumo = new DashboardResumoResponseDto();
        resumo.setIntervalo(intervalo);
        resumo.setFaturamento(1590.0);
        resumo.setVendas(2);
        resumo.setTicketMedio(795.0);
        resumo.setDescontos(50.0);
        resumo.setReceitas(1590.0);
        resumo.setDespesas(320.0);
        resumo.setResultado(1270.0);
        resumo.setFaturamentoPorDia(pontos);
        resumo.setFaturamentoPorCategoria(categorias);
        resumo.setServicosMaisVendidos(ranking);

        // Assert
        assertEquals(intervalo, resumo.getIntervalo());
        assertEquals(1590.0, resumo.getFaturamento());
        assertEquals(2, resumo.getVendas());
        assertEquals(795.0, resumo.getTicketMedio());
        assertEquals(50.0, resumo.getDescontos());
        assertEquals(1590.0, resumo.getReceitas());
        assertEquals(320.0, resumo.getDespesas());
        assertEquals(1270.0, resumo.getResultado());
        assertEquals(pontos, resumo.getFaturamentoPorDia());
        assertEquals(categorias, resumo.getFaturamentoPorCategoria());
        assertEquals(ranking, resumo.getServicosMaisVendidos());
    }
}
