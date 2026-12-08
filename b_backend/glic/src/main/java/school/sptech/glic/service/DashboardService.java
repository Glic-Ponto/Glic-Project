package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class DashboardService {

    private static final String PERIODO_PERSONALIZADO = "personalizado";
    private static final String PERIODO_30_DIAS = "30dias";
    private static final String PERIODO_7_DIAS = "7dias";
    private static final String TIPO_RECEITA = "RECEITA";
    private static final String TIPO_DESPESA = "DESPESA";
    private static final String CATEGORIA_PADRAO = "Sem categoria";
    private static final String SERVICO_PADRAO = "Serviço não informado";
    private static final String MSG_PERIODO_INVALIDO = "Informe um período personalizado válido.";
    private static final int LIMITE_RANKING_SERVICOS = 5;

    private static final DateTimeFormatter FORMATADOR_CURTO = DateTimeFormatter.ofPattern("dd/MM");
    private static final DateTimeFormatter FORMATADOR_COMPLETO = DateTimeFormatter.ofPattern(
            "EEEE, d 'de' MMMM 'de' yyyy",
            Locale.forLanguageTag("pt-BR")
    );

    private final VendaRepository vendaRepository;
    private final MovimentacaoFinanceiraRepository movimentacaoRepository;

    public DashboardService(
            VendaRepository vendaRepository,
            MovimentacaoFinanceiraRepository movimentacaoRepository
    ) {
        this.vendaRepository = vendaRepository;
        this.movimentacaoRepository = movimentacaoRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResumoResponseDto obterResumo(String periodo, LocalDate dataInicio, LocalDate dataFim) {
        IntervaloDashboardDto intervalo = calcularIntervalo(periodo, dataInicio, dataFim);

        List<Venda> vendas = vendaRepository.findPagasNoPeriodo(
                intervalo.getInicio(),
                intervalo.getFim()
        );

        List<PontoGraficoDto> faturamentoPorDia = criarSerie(intervalo);
        Map<String, PontoGraficoDto> indicePontosPorDia = indexarSeriePorChave(faturamentoPorDia, intervalo.isPorHora());
        Map<String, Double> mapaCategorias = new HashMap<>();
        Map<String, Integer> mapaServicos = new HashMap<>();

        double faturamentoTotal = 0.0;
        double descontosTotal = 0.0;

        for (Venda venda : vendas) {
            double valorVenda = venda.getValorTotal() != null ? venda.getValorTotal() : 0.0;
            double valorDesconto = venda.getDesconto() != null ? venda.getDesconto() : 0.0;

            faturamentoTotal += valorVenda;
            descontosTotal += valorDesconto;

            LocalDateTime dataIndicador = venda.getDataPagamento() != null ? venda.getDataPagamento() : venda.getDataVenda();
            adicionarValorNoGrafico(
                    faturamentoPorDia,
                    indicePontosPorDia,
                    intervalo.isPorHora(),
                    dataIndicador,
                    valorVenda
            );

            if (venda.getItens() != null) {
                for (ItemVenda item : venda.getItens()) {
                    double subtotalItem = item.getSubtotal() != null ? item.getSubtotal() : 0.0;
                    int quantidade = item.getQuantidade() != null ? item.getQuantidade() : 0;

                    Produto produto = item.getProduto();
                    String categoria;
                    if (item.getCategoriaSnapshot() != null && !item.getCategoriaSnapshot().isBlank()) {
                        categoria = item.getCategoriaSnapshot();
                    } else if (produto != null && produto.getCategoria() != null && !produto.getCategoria().isBlank()) {
                        categoria = produto.getCategoria();
                    } else {
                        categoria = produto == null ? "Serviços" : CATEGORIA_PADRAO;
                    }

                    String servico = item.getNomeSnapshot() != null ? item.getNomeSnapshot() : obterNomeServico(produto);

                    mapaCategorias.merge(categoria, subtotalItem, Double::sum);
                    mapaServicos.merge(servico, quantidade, Integer::sum);
                }
            }
        }

        List<MovimentacaoFinanceira> listaReceitas = movimentacaoRepository
                .findByTipoIgnoreCaseAndDataMovimentacaoBetween(TIPO_RECEITA, intervalo.getInicio(), intervalo.getFim());
        List<MovimentacaoFinanceira> listaDespesas = movimentacaoRepository
                .findByTipoIgnoreCaseAndDataMovimentacaoBetween(TIPO_DESPESA, intervalo.getInicio(), intervalo.getFim());

        double totalReceitas = somarMovimentacoes(listaReceitas);
        double totalDespesas = somarMovimentacoes(listaDespesas);
        double resultadoFinanceiro = totalReceitas - totalDespesas;
        double ticketMedio = vendas.isEmpty() ? 0.0 : faturamentoTotal / vendas.size();

        arredondarSerie(faturamentoPorDia);
        List<CategoriaValorDto> faturamentoPorCategoria = montarListaCategorias(mapaCategorias);
        List<ServicoRankingDto> servicosMaisVendidos = montarRankingServicos(mapaServicos);

        DashboardResumoResponseDto resumo = new DashboardResumoResponseDto();
        resumo.setIntervalo(intervalo);
        resumo.setFaturamento(arredondar(faturamentoTotal));
        resumo.setVendas(vendas.size());
        resumo.setTicketMedio(arredondar(ticketMedio));
        resumo.setDescontos(arredondar(descontosTotal));
        resumo.setReceitas(arredondar(totalReceitas));
        resumo.setDespesas(arredondar(totalDespesas));
        resumo.setResultado(arredondar(resultadoFinanceiro));
        resumo.setFaturamentoPorDia(faturamentoPorDia);
        resumo.setFaturamentoPorCategoria(faturamentoPorCategoria);
        resumo.setServicosMaisVendidos(servicosMaisVendidos);

        return resumo;
    }

    private String obterNomeServico(Produto produto) {
        if (produto == null) {
            return SERVICO_PADRAO;
        }
        if (produto.getDescricao() != null && !produto.getDescricao().isBlank()) {
            return produto.getDescricao();
        }
        if (produto.getNome() != null && !produto.getNome().isBlank()) {
            return produto.getNome();
        }
        return SERVICO_PADRAO;
    }

    public IntervaloDashboardDto calcularIntervalo(String periodo, LocalDate dataInicio, LocalDate dataFim) {
        String periodoNormalizado = periodo != null ? periodo.trim() : "";

        if (PERIODO_PERSONALIZADO.equalsIgnoreCase(periodoNormalizado)) {
            if (dataInicio == null || dataFim == null || dataFim.isBefore(dataInicio)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, MSG_PERIODO_INVALIDO);
            }
            LocalDateTime inicio = dataInicio.atStartOfDay();
            LocalDateTime fim = dataFim.atTime(23, 59, 59);
            boolean porHora = dataInicio.isEqual(dataFim);
            return new IntervaloDashboardDto(inicio, fim, porHora);
        }

        int dias = 1;
        if (PERIODO_30_DIAS.equalsIgnoreCase(periodoNormalizado)) {
            dias = 30;
        } else if (PERIODO_7_DIAS.equalsIgnoreCase(periodoNormalizado)) {
            dias = 7;
        }

        LocalDate hoje = LocalDate.now();
        LocalDate diaInicial = hoje.minusDays(dias - 1);

        LocalDateTime inicio = diaInicial.atStartOfDay();
        LocalDateTime fim = hoje.atTime(23, 59, 59);
        boolean porHora = (dias == 1);

        return new IntervaloDashboardDto(inicio, fim, porHora);
    }

    private List<PontoGraficoDto> criarSerie(IntervaloDashboardDto intervalo) {
        List<PontoGraficoDto> pontos = new ArrayList<>();

        if (intervalo.isPorHora()) {
            String dataChave = intervalo.getInicio().toLocalDate().toString();
            for (int hora = 0; hora < 24; hora++) {
                String nomeHora = String.format("%02d:00", hora);
                String rotuloCompleto = dataChave + " " + nomeHora;
                pontos.add(new PontoGraficoDto(nomeHora, rotuloCompleto, 0.0, dataChave));
            }
            return pontos;
        }

        LocalDate atual = intervalo.getInicio().toLocalDate();
        LocalDate dataFinal = intervalo.getFim().toLocalDate();

        while (!atual.isAfter(dataFinal)) {
            String nome = atual.format(FORMATADOR_CURTO);
            String rotuloCompleto = atual.format(FORMATADOR_COMPLETO);
            String chave = atual.toString();
            pontos.add(new PontoGraficoDto(nome, rotuloCompleto, 0.0, chave));
            atual = atual.plusDays(1);
        }

        return pontos;
    }

    private Map<String, PontoGraficoDto> indexarSeriePorChave(List<PontoGraficoDto> pontos, boolean porHora) {
        if (porHora) {
            return Map.of();
        }
        Map<String, PontoGraficoDto> indice = new HashMap<>(pontos.size());
        for (PontoGraficoDto ponto : pontos) {
            indice.put(ponto.getChave(), ponto);
        }
        return indice;
    }

    private void adicionarValorNoGrafico(
            List<PontoGraficoDto> pontos,
            Map<String, PontoGraficoDto> indicePorChave,
            boolean porHora,
            LocalDateTime dataVenda,
            double valorVenda
    ) {
        if (dataVenda == null) {
            return;
        }

        if (porHora) {
            PontoGraficoDto ponto = pontos.get(dataVenda.getHour());
            ponto.setValor(ponto.getValor() + valorVenda);
            return;
        }

        PontoGraficoDto ponto = indicePorChave.get(dataVenda.toLocalDate().toString());
        if (ponto != null) {
            ponto.setValor(ponto.getValor() + valorVenda);
        }
    }

    private void arredondarSerie(List<PontoGraficoDto> pontos) {
        for (PontoGraficoDto ponto : pontos) {
            ponto.setValor(arredondar(ponto.getValor()));
        }
    }

    private double somarMovimentacoes(List<MovimentacaoFinanceira> movimentacoes) {
        double soma = 0.0;
        for (MovimentacaoFinanceira mov : movimentacoes) {
            if (mov.getValor() != null) {
                soma += mov.getValor();
            }
        }
        return soma;
    }

    private List<CategoriaValorDto> montarListaCategorias(Map<String, Double> mapaCategorias) {
        List<CategoriaValorDto> lista = new ArrayList<>();
        for (Map.Entry<String, Double> entrada : mapaCategorias.entrySet()) {
            lista.add(new CategoriaValorDto(entrada.getKey(), arredondar(entrada.getValue())));
        }
        lista.sort(
                Comparator.comparingDouble(CategoriaValorDto::getValor).reversed()
                        .thenComparing(CategoriaValorDto::getNome, String.CASE_INSENSITIVE_ORDER)
        );
        return lista;
    }

    private List<ServicoRankingDto> montarRankingServicos(Map<String, Integer> mapaServicos) {
        List<Map.Entry<String, Integer>> entradas = new ArrayList<>(mapaServicos.entrySet());
        entradas.sort(
                Comparator.<Map.Entry<String, Integer>>comparingInt(Map.Entry::getValue).reversed()
                        .thenComparing(Map.Entry::getKey, String.CASE_INSENSITIVE_ORDER)
        );

        List<ServicoRankingDto> ranking = new ArrayList<>();
        int limite = Math.min(LIMITE_RANKING_SERVICOS, entradas.size());
        for (int i = 0; i < limite; i++) {
            Map.Entry<String, Integer> entrada = entradas.get(i);
            String id = entrada.getKey() + "-" + i;
            ranking.add(new ServicoRankingDto(id, entrada.getKey(), entrada.getValue()));
        }
        return ranking;
    }

    private double arredondar(double valor) {
        return BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
