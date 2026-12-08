package school.sptech.glic.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.CategoriaValorDto;
import school.sptech.glic.dto.DashboardResumoResponseDto;
import school.sptech.glic.dto.IntervaloDashboardDto;
import school.sptech.glic.dto.PontoGraficoDto;
import school.sptech.glic.dto.ServicoRankingDto;
import school.sptech.glic.entity.ItemVenda;
import school.sptech.glic.entity.MovimentacaoFinanceira;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.entity.Venda;
import school.sptech.glic.repository.MovimentacaoFinanceiraRepository;
import school.sptech.glic.repository.VendaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("DashboardService - Testes Unitários das Regras de Negócio da Dashboard")
class DashboardServiceTest {

    @Mock
    private VendaRepository vendaRepository;

    @Mock
    private MovimentacaoFinanceiraRepository movimentacaoRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Nested
    @DisplayName("RN01 - Cálculo de intervalo de período (calcularIntervalo)")
    class CalcularIntervaloTests {

        @Test
        @DisplayName("Dado que o período é 'hoje', deve retornar intervalo do dia atual agrupado por hora")
        void deveCalcularIntervaloParaHoje() {
            // Arrange
            LocalDate hoje = LocalDate.now();

            // Act
            IntervaloDashboardDto intervalo = dashboardService.calcularIntervalo("hoje", null, null);

            // Assert
            assertNotNull(intervalo);
            assertEquals(hoje.atStartOfDay(), intervalo.getInicio());
            assertEquals(hoje.atTime(23, 59, 59), intervalo.getFim());
            assertTrue(intervalo.isPorHora());
        }

        @Test
        @DisplayName("Dado que o período é nulo ou não reconhecido, deve aplicar fallback para hoje agrupado por hora")
        void deveAplicarFallbackParaHojeQuandoPeriodoNuloOuDesconhecido() {
            // Arrange
            LocalDate hoje = LocalDate.now();

            // Act
            IntervaloDashboardDto intervaloNulo = dashboardService.calcularIntervalo(null, null, null);
            IntervaloDashboardDto intervaloDesconhecido = dashboardService.calcularIntervalo("semestral", null, null);

            // Assert
            assertEquals(hoje.atStartOfDay(), intervaloNulo.getInicio());
            assertEquals(hoje.atTime(23, 59, 59), intervaloNulo.getFim());
            assertTrue(intervaloNulo.isPorHora());

            assertEquals(hoje.atStartOfDay(), intervaloDesconhecido.getInicio());
            assertEquals(hoje.atTime(23, 59, 59), intervaloDesconhecido.getFim());
            assertTrue(intervaloDesconhecido.isPorHora());
        }

        @Test
        @DisplayName("Dado que o período é '7dias' (case-insensitive e com espaços), deve retornar intervalo dos últimos 7 dias agrupado por dia")
        void deveCalcularIntervaloPara7Dias() {
            // Arrange
            LocalDate hoje = LocalDate.now();

            // Act
            IntervaloDashboardDto intervalo = dashboardService.calcularIntervalo("  7DIAS  ", null, null);

            // Assert
            assertEquals(hoje.minusDays(6).atStartOfDay(), intervalo.getInicio());
            assertEquals(hoje.atTime(23, 59, 59), intervalo.getFim());
            assertFalse(intervalo.isPorHora());
        }

        @Test
        @DisplayName("Dado que o período é '30dias' (case-insensitive), deve retornar intervalo dos últimos 30 dias agrupado por dia")
        void deveCalcularIntervaloPara30Dias() {
            // Arrange
            LocalDate hoje = LocalDate.now();

            // Act
            IntervaloDashboardDto intervalo = dashboardService.calcularIntervalo("30Dias", null, null);

            // Assert
            assertEquals(hoje.minusDays(29).atStartOfDay(), intervalo.getInicio());
            assertEquals(hoje.atTime(23, 59, 59), intervalo.getFim());
            assertFalse(intervalo.isPorHora());
        }

        @Test
        @DisplayName("Dado que o período é 'personalizado' com data inicial igual à final, deve agrupar por hora")
        void deveCalcularIntervaloPersonalizadoDeUmUnicoDiaPorHora() {
            // Arrange
            LocalDate dia = LocalDate.of(2026, 10, 15);

            // Act
            IntervaloDashboardDto intervalo = dashboardService.calcularIntervalo("personalizado", dia, dia);

            // Assert
            assertEquals(dia.atStartOfDay(), intervalo.getInicio());
            assertEquals(dia.atTime(23, 59, 59), intervalo.getFim());
            assertTrue(intervalo.isPorHora());
        }

        @Test
        @DisplayName("Dado que o período é 'personalizado' com múltiplos dias, deve agrupar por dia")
        void deveCalcularIntervaloPersonalizadoMultiplosDiasPorDia() {
            // Arrange
            LocalDate inicio = LocalDate.of(2026, 10, 1);
            LocalDate fim = LocalDate.of(2026, 10, 10);

            // Act
            IntervaloDashboardDto intervalo = dashboardService.calcularIntervalo("PERSONALIZADO", inicio, fim);

            // Assert
            assertEquals(inicio.atStartOfDay(), intervalo.getInicio());
            assertEquals(fim.atTime(23, 59, 59), intervalo.getFim());
            assertFalse(intervalo.isPorHora());
        }

        @Test
        @DisplayName("Dado que o período é 'personalizado' sem data inicial, deve lançar ResponseStatusException 400")
        void deveLancarExcecaoQuandoPersonalizadoSemDataInicio() {
            // Arrange
            LocalDate fim = LocalDate.of(2026, 10, 10);

            // Act
            ResponseStatusException exception = assertThrows(
                    ResponseStatusException.class,
                    () -> dashboardService.calcularIntervalo("personalizado", null, fim)
            );

            // Assert
            assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
            assertEquals("Informe um período personalizado válido.", exception.getReason());
        }

        @Test
        @DisplayName("Dado que o período é 'personalizado' sem data final, deve lançar ResponseStatusException 400")
        void deveLancarExcecaoQuandoPersonalizadoSemDataFim() {
            // Arrange
            LocalDate inicio = LocalDate.of(2026, 10, 1);

            // Act
            ResponseStatusException exception = assertThrows(
                    ResponseStatusException.class,
                    () -> dashboardService.calcularIntervalo("personalizado", inicio, null)
            );

            // Assert
            assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
            assertEquals("Informe um período personalizado válido.", exception.getReason());
        }

        @Test
        @DisplayName("Dado que o período é 'personalizado' com data final anterior à inicial, deve lançar ResponseStatusException 400")
        void deveLancarExcecaoQuandoDataFimAnteriorADataInicio() {
            // Arrange
            LocalDate inicio = LocalDate.of(2026, 10, 20);
            LocalDate fim = LocalDate.of(2026, 10, 10);

            // Act
            ResponseStatusException exception = assertThrows(
                    ResponseStatusException.class,
                    () -> dashboardService.calcularIntervalo("personalizado", inicio, fim)
            );

            // Assert
            assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
            assertEquals("Informe um período personalizado válido.", exception.getReason());
        }
    }

    @Nested
    @DisplayName("RN02 a RN06 - Consolidação de KPIs, Gráficos, Categorias, Ranking e Financeiro (obterResumo)")
    class ObterResumoTests {

        @Test
        @DisplayName("Dado que não existem vendas nem movimentações no período 'hoje', deve retornar KPIs zerados e 24 pontos horários")
        void deveRetornarResumoZeradoQuandoNaoHouverDados() {
            // Arrange
            when(vendaRepository.findPagasNoPeriodo(any(), any())).thenReturn(List.of());
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("RECEITA"), any(), any()))
                    .thenReturn(List.of());
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("DESPESA"), any(), any()))
                    .thenReturn(List.of());

            // Act
            DashboardResumoResponseDto resumo = dashboardService.obterResumo("hoje", null, null);

            // Assert
            assertNotNull(resumo);
            assertTrue(resumo.getIntervalo().isPorHora());
            assertEquals(0.0, resumo.getFaturamento());
            assertEquals(0, resumo.getVendas());
            assertEquals(0.0, resumo.getTicketMedio());
            assertEquals(0.0, resumo.getDescontos());
            assertEquals(0.0, resumo.getReceitas());
            assertEquals(0.0, resumo.getDespesas());
            assertEquals(0.0, resumo.getResultado());
            assertEquals(24, resumo.getFaturamentoPorDia().size());
            assertEquals("00:00", resumo.getFaturamentoPorDia().get(0).getNome());
            assertEquals("23:00", resumo.getFaturamentoPorDia().get(23).getNome());
            assertTrue(resumo.getFaturamentoPorDia().stream().allMatch(p -> p.getValor() == 0.0));
            assertTrue(resumo.getFaturamentoPorCategoria().isEmpty());
            assertTrue(resumo.getServicosMaisVendidos().isEmpty());

            verify(vendaRepository).findPagasNoPeriodo(
                    resumo.getIntervalo().getInicio(),
                    resumo.getIntervalo().getFim()
            );
            verify(movimentacaoRepository).findByTipoIgnoreCaseAndDataMovimentacaoBetween(
                    "RECEITA",
                    resumo.getIntervalo().getInicio(),
                    resumo.getIntervalo().getFim()
            );
            verify(movimentacaoRepository).findByTipoIgnoreCaseAndDataMovimentacaoBetween(
                    "DESPESA",
                    resumo.getIntervalo().getInicio(),
                    resumo.getIntervalo().getFim()
            );
        }

        @Test
        @DisplayName("Dado que o período personalizado é inválido em obterResumo, deve lançar 400 sem consultar repositórios")
        void deveRejeitarPeriodoInvalidoSemConsultarRepositorios() {
            // Arrange
            LocalDate inicio = LocalDate.of(2026, 10, 20);
            LocalDate fim = LocalDate.of(2026, 10, 10);

            // Act
            ResponseStatusException exception = assertThrows(
                    ResponseStatusException.class,
                    () -> dashboardService.obterResumo("personalizado", inicio, fim)
            );

            // Assert
            assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
            assertEquals("Informe um período personalizado válido.", exception.getReason());
            verifyNoInteractions(vendaRepository, movimentacaoRepository);
        }

        @Test
        @DisplayName("Dado que existem vendas no mesmo dia e na mesma hora, deve calcular KPIs, acumular pontos por hora e ordenar categorias")
        void deveCalcularResumoCompletoAgrupadoPorHora() {
            // Arrange
            LocalDate dia = LocalDate.of(2026, 10, 27);
            Produto pelicula = criarProduto("Película automotiva", "Instalação de insulfilm", "Películas");
            Produto multimidia = criarProduto("Central multimídia", "Instalação de multimídia", "Multimídia");
            Produto cameraRe = criarProduto("Câmera de ré", "Instalação de acessórios", "Acessórios");

            Venda venda1 = criarVenda(dia.atTime(9, 15), 570.0, 10.0, List.of(
                    criarItem(pelicula, 2, 360.0),
                    criarItem(cameraRe, 1, 220.0)
            ));
            Venda venda2 = criarVenda(dia.atTime(9, 45), 890.0, 0.0, List.of(
                    criarItem(multimidia, 1, 890.0)
            ));
            Venda venda3 = criarVenda(dia.atTime(14, 30), 140.0, 40.0, List.of(
                    criarItem(pelicula, 1, 180.0)
            ));

            MovimentacaoFinanceira receita1 = criarMovimentacao("RECEITA", dia.atTime(9, 15), 570.0);
            MovimentacaoFinanceira receita2 = criarMovimentacao("RECEITA", dia.atTime(9, 45), 890.0);
            MovimentacaoFinanceira receita3 = criarMovimentacao("RECEITA", dia.atTime(14, 30), 140.0);
            MovimentacaoFinanceira despesa1 = criarMovimentacao("DESPESA", dia.atTime(8, 30), 320.0);

            when(vendaRepository.findPagasNoPeriodo(dia.atStartOfDay(), dia.atTime(23, 59, 59)))
                    .thenReturn(List.of(venda1, venda2, venda3));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween("RECEITA", dia.atStartOfDay(), dia.atTime(23, 59, 59)))
                    .thenReturn(List.of(receita1, receita2, receita3));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween("DESPESA", dia.atStartOfDay(), dia.atTime(23, 59, 59)))
                    .thenReturn(List.of(despesa1));

            // Act
            DashboardResumoResponseDto resumo = dashboardService.obterResumo("personalizado", dia, dia);

            // Assert - KPIs (ticket médio arredondado para 2 casas decimais: 1600 / 3 = 533.33)
            assertEquals(1600.0, resumo.getFaturamento());
            assertEquals(3, resumo.getVendas());
            assertEquals(533.33, resumo.getTicketMedio());
            assertEquals(50.0, resumo.getDescontos());

            // Assert - Financeiro
            assertEquals(1600.0, resumo.getReceitas(), 0.001);
            assertEquals(320.0, resumo.getDespesas(), 0.001);
            assertEquals(1280.0, resumo.getResultado(), 0.001);

            // Assert - Gráfico por hora (24 horas, com soma na hora 09:00 e valor na hora 14:00)
            assertTrue(resumo.getIntervalo().isPorHora());
            assertEquals(24, resumo.getFaturamentoPorDia().size());
            PontoGraficoDto ponto9h = resumo.getFaturamentoPorDia().get(9);
            assertEquals("09:00", ponto9h.getNome());
            assertEquals("2026-10-27 09:00", ponto9h.getRotuloCompleto());
            assertEquals("2026-10-27", ponto9h.getChave());
            assertEquals(1460.0, ponto9h.getValor(), 0.001);

            PontoGraficoDto ponto14h = resumo.getFaturamentoPorDia().get(14);
            assertEquals("14:00", ponto14h.getNome());
            assertEquals(140.0, ponto14h.getValor(), 0.001);
            assertEquals(0.0, resumo.getFaturamentoPorDia().get(0).getValor(), 0.001);

            // Assert - Categorias ordenadas decrescentemente por valor
            List<CategoriaValorDto> categorias = resumo.getFaturamentoPorCategoria();
            assertEquals(3, categorias.size());
            assertEquals("Multimídia", categorias.get(0).getNome());
            assertEquals(890.0, categorias.get(0).getValor(), 0.001);
            assertEquals("Películas", categorias.get(1).getNome());
            assertEquals(540.0, categorias.get(1).getValor(), 0.001);
            assertEquals("Acessórios", categorias.get(2).getNome());
            assertEquals(220.0, categorias.get(2).getValor(), 0.001);

            // Assert - Ranking de serviços ordenado decrescentemente por quantidade
            List<ServicoRankingDto> ranking = resumo.getServicosMaisVendidos();
            assertEquals(3, ranking.size());
            assertEquals("Instalação de insulfilm", ranking.get(0).getNome());
            assertEquals("Instalação de insulfilm-0", ranking.get(0).getId());
            assertEquals(3, ranking.get(0).getQuantidade());
        }

        @Test
        @DisplayName("Dado que o período é de múltiplos dias, deve agrupar série por dia com formatação pt-BR e calcular resultado negativo")
        void deveCalcularResumoAgrupadoPorDiaComResultadoNegativo() {
            // Arrange
            LocalDate inicio = LocalDate.of(2026, 10, 1);
            LocalDate fim = LocalDate.of(2026, 10, 3);
            Produto pelicula = criarProduto("Película", "Instalação de insulfilm", "Películas");

            Venda vendaDia1Manha = criarVenda(inicio.atTime(10, 0), 200.0, 0.0, List.of(
                    criarItem(pelicula, 1, 200.0)
            ));
            Venda vendaDia1Tarde = criarVenda(inicio.atTime(16, 0), 300.0, 20.0, List.of(
                    criarItem(pelicula, 2, 320.0)
            ));
            Venda vendaDia3 = criarVenda(fim.atTime(11, 30), 150.0, 0.0, List.of(
                    criarItem(pelicula, 1, 150.0)
            ));
            // Venda com data fora das chaves da série (defensivo)
            Venda vendaForaSerie = criarVenda(LocalDate.of(2026, 9, 25).atTime(12, 0), 50.0, 0.0, List.of());

            MovimentacaoFinanceira receita = criarMovimentacao("RECEITA", inicio.atTime(10, 0), 650.0);
            MovimentacaoFinanceira despesa = criarMovimentacao("DESPESA", inicio.plusDays(1).atTime(9, 0), 1200.0);

            when(vendaRepository.findPagasNoPeriodo(inicio.atStartOfDay(), fim.atTime(23, 59, 59)))
                    .thenReturn(List.of(vendaDia1Manha, vendaDia1Tarde, vendaDia3, vendaForaSerie));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween("RECEITA", inicio.atStartOfDay(), fim.atTime(23, 59, 59)))
                    .thenReturn(List.of(receita));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween("DESPESA", inicio.atStartOfDay(), fim.atTime(23, 59, 59)))
                    .thenReturn(List.of(despesa));

            // Act
            DashboardResumoResponseDto resumo = dashboardService.obterResumo("personalizado", inicio, fim);

            // Assert
            assertFalse(resumo.getIntervalo().isPorHora());
            assertEquals(3, resumo.getFaturamentoPorDia().size());

            DateTimeFormatter formatadorCompleto = DateTimeFormatter.ofPattern(
                    "EEEE, d 'de' MMMM 'de' yyyy",
                    Locale.forLanguageTag("pt-BR")
            );

            PontoGraficoDto pontoDia1 = resumo.getFaturamentoPorDia().get(0);
            assertEquals("01/10", pontoDia1.getNome());
            assertEquals(inicio.format(formatadorCompleto), pontoDia1.getRotuloCompleto());
            assertEquals("2026-10-01", pontoDia1.getChave());
            assertEquals(500.0, pontoDia1.getValor(), 0.001);

            PontoGraficoDto pontoDia2 = resumo.getFaturamentoPorDia().get(1);
            assertEquals("02/10", pontoDia2.getNome());
            assertEquals(0.0, pontoDia2.getValor(), 0.001);

            PontoGraficoDto pontoDia3 = resumo.getFaturamentoPorDia().get(2);
            assertEquals("03/10", pontoDia3.getNome());
            assertEquals(150.0, pontoDia3.getValor(), 0.001);

            // Resultado financeiro negativo (650 - 1200 = -550)
            assertEquals(650.0, resumo.getReceitas(), 0.001);
            assertEquals(1200.0, resumo.getDespesas(), 0.001);
            assertEquals(-550.0, resumo.getResultado(), 0.001);
        }

        @Test
        @DisplayName("Dado que há mais de 5 serviços distintos vendidos, deve retornar ranking limitado ao Top 5 em ordem decrescente")
        void deveLimitarRankingServicosAosCincoMaisVendidos() {
            // Arrange
            LocalDate dia = LocalDate.of(2026, 10, 27);
            Venda venda = criarVenda(dia.atTime(10, 0), 2800.0, 0.0, List.of(
                    criarItem(criarProduto("P1", "Serviço A", "Cat"), 1, 100.0),
                    criarItem(criarProduto("P2", "Serviço B", "Cat"), 8, 800.0),
                    criarItem(criarProduto("P3", "Serviço C", "Cat"), 5, 500.0),
                    criarItem(criarProduto("P4", "Serviço D", "Cat"), 2, 200.0),
                    criarItem(criarProduto("P5", "Serviço E", "Cat"), 10, 1000.0),
                    criarItem(criarProduto("P6", "Serviço F", "Cat"), 6, 600.0),
                    criarItem(criarProduto("P7", "Serviço G", "Cat"), 4, 400.0)
            ));

            when(vendaRepository.findPagasNoPeriodo(any(), any())).thenReturn(List.of(venda));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("RECEITA"), any(), any()))
                    .thenReturn(List.of());
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("DESPESA"), any(), any()))
                    .thenReturn(List.of());

            // Act
            DashboardResumoResponseDto resumo = dashboardService.obterResumo("personalizado", dia, dia);

            // Assert
            List<ServicoRankingDto> ranking = resumo.getServicosMaisVendidos();
            assertEquals(5, ranking.size());

            assertEquals("Serviço E", ranking.get(0).getNome());
            assertEquals("Serviço E-0", ranking.get(0).getId());
            assertEquals(10, ranking.get(0).getQuantidade());

            assertEquals("Serviço B", ranking.get(1).getNome());
            assertEquals("Serviço B-1", ranking.get(1).getId());
            assertEquals(8, ranking.get(1).getQuantidade());

            assertEquals("Serviço F", ranking.get(2).getNome());
            assertEquals("Serviço F-2", ranking.get(2).getId());
            assertEquals(6, ranking.get(2).getQuantidade());

            assertEquals("Serviço C", ranking.get(3).getNome());
            assertEquals("Serviço C-3", ranking.get(3).getId());
            assertEquals(5, ranking.get(3).getQuantidade());

            assertEquals("Serviço G", ranking.get(4).getNome());
            assertEquals("Serviço G-4", ranking.get(4).getId());
            assertEquals(4, ranking.get(4).getQuantidade());
        }

        @Test
        @DisplayName("Dado que produtos possuem descrição/nome/categoria ausentes ou em branco, deve aplicar fallbacks corretos sem falhar")
        void deveAplicarFallbacksParaCamposNulosOuEmBranco() {
            // Arrange
            LocalDate dia = LocalDate.of(2026, 10, 27);

            // Produto sem descrição (usa nome) e categoria nula -> "Sem categoria"
            Produto semDescricao = criarProduto("Alarme Positron", null, null);
            // Produto com descrição em branco (usa nome) e categoria em branco -> "Sem categoria"
            Produto descricaoEmBranco = criarProduto("Trava Elétrica", "   ", "   ");
            // Produto sem descrição e sem nome -> "Serviço não informado"
            Produto semNomeEDescricao = criarProduto(null, null, "Acessórios");
            // Produto com nome em branco e descrição em branco -> "Serviço não informado"
            Produto tudoEmBranco = criarProduto("  ", "  ", "Acessórios");

            ItemVenda itemComProdutoNulo = new ItemVenda();
            itemComProdutoNulo.setProduto(null);
            itemComProdutoNulo.setQuantidade(2);
            itemComProdutoNulo.setSubtotal(100.0);

            ItemVenda itemComValoresNulos = new ItemVenda();
            itemComValoresNulos.setProduto(semDescricao);
            itemComValoresNulos.setQuantidade(null);
            itemComValoresNulos.setSubtotal(null);

            Venda vendaComFallbacks = criarVenda(dia.atTime(11, 0), 400.0, 20.0, List.of(
                    criarItem(semDescricao, 3, 150.0),
                    criarItem(descricaoEmBranco, 2, 100.0),
                    criarItem(semNomeEDescricao, 1, 50.0),
                    criarItem(tudoEmBranco, 1, 50.0),
                    itemComProdutoNulo,
                    itemComValoresNulos
            ));

            // Venda com todos os campos opcionais nulos (valorTotal, desconto, dataVenda, itens)
            Venda vendaNula = new Venda();
            vendaNula.setValorTotal(null);
            vendaNula.setDesconto(null);
            vendaNula.setDataVenda(null);
            vendaNula.setItens(null);

            MovimentacaoFinanceira receitaValida = criarMovimentacao("RECEITA", dia.atTime(11, 0), 400.0);
            MovimentacaoFinanceira receitaNula = criarMovimentacao("RECEITA", dia.atTime(12, 0), null);
            MovimentacaoFinanceira despesaNula = criarMovimentacao("DESPESA", dia.atTime(13, 0), null);

            when(vendaRepository.findPagasNoPeriodo(any(), any()))
                    .thenReturn(List.of(vendaComFallbacks, vendaNula));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("RECEITA"), any(), any()))
                    .thenReturn(List.of(receitaValida, receitaNula));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("DESPESA"), any(), any()))
                    .thenReturn(List.of(despesaNula));

            // Act
            DashboardResumoResponseDto resumo = dashboardService.obterResumo("personalizado", dia, dia);

            // Assert - KPIs e financeiro tratam nulos como 0.0
            assertEquals(400.0, resumo.getFaturamento(), 0.001);
            assertEquals(2, resumo.getVendas());
            assertEquals(200.0, resumo.getTicketMedio(), 0.001);
            assertEquals(20.0, resumo.getDescontos(), 0.001);
            assertEquals(400.0, resumo.getReceitas(), 0.001);
            assertEquals(0.0, resumo.getDespesas(), 0.001);
            assertEquals(400.0, resumo.getResultado(), 0.001);

            // Assert - Categorias ("Sem categoria": 150 + 100 + 0 = 250; "Acessórios": 50 + 50 = 100;
            // item sem produto é serviço -> "Serviços": 100; empate desfeito em ordem alfabética)
            assertEquals(3, resumo.getFaturamentoPorCategoria().size());
            assertEquals("Sem categoria", resumo.getFaturamentoPorCategoria().get(0).getNome());
            assertEquals(250.0, resumo.getFaturamentoPorCategoria().get(0).getValor(), 0.001);
            assertEquals("Acessórios", resumo.getFaturamentoPorCategoria().get(1).getNome());
            assertEquals(100.0, resumo.getFaturamentoPorCategoria().get(1).getValor(), 0.001);
            assertEquals("Serviços", resumo.getFaturamentoPorCategoria().get(2).getNome());
            assertEquals(100.0, resumo.getFaturamentoPorCategoria().get(2).getValor(), 0.001);

            // Assert - Serviços ("Serviço não informado": 1 + 1 + 2 = 4; "Alarme Positron": 3; "Trava Elétrica": 2)
            List<ServicoRankingDto> ranking = resumo.getServicosMaisVendidos();
            assertEquals(3, ranking.size());
            assertEquals("Serviço não informado", ranking.get(0).getNome());
            assertEquals(4, ranking.get(0).getQuantidade());
            assertEquals("Alarme Positron", ranking.get(1).getNome());
            assertEquals(3, ranking.get(1).getQuantidade());
            assertEquals("Trava Elétrica", ranking.get(2).getNome());
            assertEquals(2, ranking.get(2).getQuantidade());
        }

        @Test
        @DisplayName("Dado que o período é '7dias' ou '30dias', deve gerar respectivamente 7 e 30 pontos diários no gráfico")
        void deveGerarQuantidadeCorretaDePontosPara7e30Dias() {
            // Arrange
            when(vendaRepository.findPagasNoPeriodo(any(), any())).thenReturn(List.of());
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("RECEITA"), any(), any()))
                    .thenReturn(List.of());
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("DESPESA"), any(), any()))
                    .thenReturn(List.of());

            // Act
            DashboardResumoResponseDto resumo7Dias = dashboardService.obterResumo("7dias", null, null);
            DashboardResumoResponseDto resumo30Dias = dashboardService.obterResumo("30dias", null, null);

            // Assert
            assertFalse(resumo7Dias.getIntervalo().isPorHora());
            assertEquals(7, resumo7Dias.getFaturamentoPorDia().size());

            assertFalse(resumo30Dias.getIntervalo().isPorHora());
            assertEquals(30, resumo30Dias.getFaturamentoPorDia().size());
        }

        @Test
        @DisplayName("Dado que há valores com dízimas e empates em categorias e serviços, deve arredondar para 2 casas e desempatar alfabeticamente")
        void deveArredondarValoresMonetariosEDesempatarAlfabeticamente() {
            // Arrange
            LocalDate dia = LocalDate.of(2026, 10, 27);
            Produto prodZ = criarProduto("Produto Z", "Instalação Z", "Zeta");
            Produto prodA = criarProduto("Produto A", "Instalação A", "Alfa");

            Venda venda1 = criarVenda(dia.atTime(10, 0), 0.1, 0.0, List.of(
                    criarItem(prodZ, 2, 0.1)
            ));
            Venda venda2 = criarVenda(dia.atTime(10, 30), 0.2, 0.0, List.of(
                    criarItem(prodA, 2, 0.2),
                    criarItem(prodZ, 0, 0.1)
            ));

            MovimentacaoFinanceira receita1 = criarMovimentacao("RECEITA", dia.atTime(10, 0), 0.1);
            MovimentacaoFinanceira receita2 = criarMovimentacao("RECEITA", dia.atTime(10, 30), 0.2);
            MovimentacaoFinanceira despesa = criarMovimentacao("DESPESA", dia.atTime(11, 0), 0.1);

            when(vendaRepository.findPagasNoPeriodo(any(), any())).thenReturn(List.of(venda1, venda2));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("RECEITA"), any(), any()))
                    .thenReturn(List.of(receita1, receita2));
            when(movimentacaoRepository.findByTipoIgnoreCaseAndDataMovimentacaoBetween(eq("DESPESA"), any(), any()))
                    .thenReturn(List.of(despesa));

            // Act
            DashboardResumoResponseDto resumo = dashboardService.obterResumo("personalizado", dia, dia);

            // Assert - Arredondamento exato sem ruído IEEE-754 (0.1 + 0.2 = 0.3)
            assertEquals(0.3, resumo.getFaturamento());
            assertEquals(0.15, resumo.getTicketMedio());
            assertEquals(0.3, resumo.getReceitas());
            assertEquals(0.1, resumo.getDespesas());
            assertEquals(0.2, resumo.getResultado());
            assertEquals(0.3, resumo.getFaturamentoPorDia().get(10).getValor());

            // Assert - Desempate alfabético em categorias (ambas com 0.2: Alfa antes de Zeta)
            assertEquals("Alfa", resumo.getFaturamentoPorCategoria().get(0).getNome());
            assertEquals(0.2, resumo.getFaturamentoPorCategoria().get(0).getValor());
            assertEquals("Zeta", resumo.getFaturamentoPorCategoria().get(1).getNome());
            assertEquals(0.2, resumo.getFaturamentoPorCategoria().get(1).getValor());

            // Assert - Desempate alfabético no ranking de serviços (ambos com quantidade 2: Instalação A antes de Instalação Z)
            assertEquals("Instalação A", resumo.getServicosMaisVendidos().get(0).getNome());
            assertEquals("Instalação Z", resumo.getServicosMaisVendidos().get(1).getNome());
        }
    }

    private Produto criarProduto(String nome, String descricao, String categoria) {
        Produto produto = new Produto();
        produto.setNome(nome);
        produto.setDescricao(descricao);
        produto.setCategoria(categoria);
        return produto;
    }

    private ItemVenda criarItem(Produto produto, Integer quantidade, Double subtotal) {
        ItemVenda item = new ItemVenda();
        item.setProduto(produto);
        item.setQuantidade(quantidade);
        item.setSubtotal(subtotal);
        return item;
    }

    private Venda criarVenda(LocalDateTime dataVenda, Double valorTotal, Double desconto, List<ItemVenda> itens) {
        Venda venda = new Venda();
        venda.setDataVenda(dataVenda);
        venda.setValorTotal(valorTotal);
        venda.setDesconto(desconto);
        venda.setItens(itens);
        return venda;
    }

    private MovimentacaoFinanceira criarMovimentacao(String tipo, LocalDateTime data, Double valor) {
        MovimentacaoFinanceira mov = new MovimentacaoFinanceira();
        mov.setTipo(tipo);
        mov.setDataMovimentacao(data);
        mov.setValor(valor);
        return mov;
    }
}
