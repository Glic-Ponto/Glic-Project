package school.sptech.glic;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import school.sptech.glic.dto.DashboardResumoResponseDto;
import school.sptech.glic.service.DashboardService;
import school.sptech.glic.service.FinanceiroService;
import school.sptech.glic.config.DataInitializer;
import school.sptech.glic.repository.ProdutoRepository;
import school.sptech.glic.repository.UsuarioRepository;
import school.sptech.glic.repository.EntradaEstoqueRepository;
import school.sptech.glic.repository.VendaRepository;
import school.sptech.glic.repository.ItemVendaRepository;
import school.sptech.glic.repository.MovimentacaoFinanceiraRepository;
import school.sptech.glic.repository.DespesaRepository;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("demo")
class GlicApplicationTests {

	@Autowired
	private DashboardService dashboardService;

	@Autowired
	private FinanceiroService financeiroService;

	@Autowired
	private DataInitializer dataInitializer;

	@Autowired
	private ProdutoRepository produtoRepository;
	@Autowired private UsuarioRepository usuarioRepository;
	@Autowired private EntradaEstoqueRepository entradaEstoqueRepository;
	@Autowired private VendaRepository vendaRepository;
	@Autowired private ItemVendaRepository itemVendaRepository;
	@Autowired private MovimentacaoFinanceiraRepository movimentacaoRepository;
	@Autowired private DespesaRepository despesaRepository;

	@Test
	@Transactional
	void seedNaoDuplicaRegistros() {
		long[] antes = contagens();
		org.junit.jupiter.api.Assertions.assertArrayEquals(new long[] {3, 6, 3, 5, 9, 8, 3}, antes);
		var produtoEditado = produtoRepository.findFirstByNomeIgnoreCase("Película automotiva").orElseThrow();
		produtoEditado.setPrecoVenda(321.0);
		produtoRepository.saveAndFlush(produtoEditado);
		dataInitializer.run();
		org.junit.jupiter.api.Assertions.assertArrayEquals(antes, contagens());
		assertEquals(321.0, produtoRepository.findById(produtoEditado.getIdProduto()).orElseThrow().getPrecoVenda());
	}

	@Test
	@Transactional
	void seedCompletaBancoParcialmentePopulado() {
		long[] antes = contagens();
		var produtoAusente = produtoRepository.findFirstByNomeIgnoreCase("Módulo amplificador").orElseThrow();
		produtoRepository.delete(produtoAusente);
		produtoRepository.flush();
		assertEquals(antes[1] - 1, produtoRepository.count());
		dataInitializer.run();
		org.junit.jupiter.api.Assertions.assertArrayEquals(antes, contagens());
	}

	private long[] contagens() {
		return new long[] {usuarioRepository.count(), produtoRepository.count(), entradaEstoqueRepository.count(),
				vendaRepository.count(), itemVendaRepository.count(), movimentacaoRepository.count(), despesaRepository.count()};
	}

	@Test
	void contextLoadsAndDashboardCalculaIndicadoresCorretamente() {
		DashboardResumoResponseDto resumoHoje = dashboardService.obterResumo("hoje", null, null);
		assertNotNull(resumoHoje);
		assertTrue(resumoHoje.getIntervalo().isPorHora());
		assertEquals(24, resumoHoje.getFaturamentoPorDia().size());
		assertTrue(resumoHoje.getVendas() >= 2);
		assertTrue(resumoHoje.getFaturamento() > 0);

		DashboardResumoResponseDto resumo30Dias = dashboardService.obterResumo("30dias", null, null);
		assertNotNull(resumo30Dias);
		assertFalse(resumo30Dias.getIntervalo().isPorHora());
		assertEquals(30, resumo30Dias.getFaturamentoPorDia().size());
		assertTrue(resumo30Dias.getVendas() >= 5);

		LocalDate hoje = LocalDate.now();
		DashboardResumoResponseDto resumoPersonalizado = dashboardService.obterResumo(
				"personalizado",
				hoje.minusDays(7),
				hoje
		);
		assertNotNull(resumoPersonalizado);
		assertFalse(resumoPersonalizado.getIntervalo().isPorHora());

		assertFalse(financeiroService.listarReceitas().isEmpty());
		assertFalse(financeiroService.listarDespesas().isEmpty());
	}

}
