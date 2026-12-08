package school.sptech.glic;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.*;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.entity.Usuario;
import school.sptech.glic.repository.*;
import school.sptech.glic.service.VendaService;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class VendaServiceIntegrationTest {
    @Autowired VendaService servico;
    @Autowired ProdutoRepository produtos;
    @Autowired UsuarioRepository usuarios;
    @Autowired VendaRepository vendas;
    @Autowired MovimentacaoFinanceiraRepository financeiro;
    @Autowired SaidaEstoqueRepository saidas;

    private Usuario usuario(String sufixo) {
        return usuarios.save(new Usuario("Vendedor " + sufixo, sufixo + "@teste.local", "teste", "FUNCIONARIO", true, LocalDateTime.now()));
    }
    private Produto produto(String sufixo, int estoque) {
        return produtos.save(new Produto("Produto " + sufixo, "Teste", "Teste", 12.34, estoque, 0, true));
    }
    private ItemVendaRequestDto itemProduto(Produto produto, int quantidade) {
        ItemVendaRequestDto item = new ItemVendaRequestDto();
        item.setTipo("produto"); item.setProdutoId(produto.getIdProduto().toString());
        item.setNome(produto.getNome()); item.setCategoria(produto.getCategoria());
        item.setQuantidade(quantidade); item.setPreco(12.34);
        return item;
    }
    private ItemVendaRequestDto itemServico() {
        ItemVendaRequestDto item = new ItemVendaRequestDto();
        item.setTipo("servico"); item.setNome("Instalação"); item.setCategoria("Serviços");
        item.setQuantidade(1); item.setPreco(20.00); item.setArea("Painel");
        item.setTipoVeiculo("Carro");
        return item;
    }
    private VendaRequestDto pedido(String codigo, Usuario usuario, String status, ItemVendaRequestDto... itens) {
        VendaRequestDto dto = new VendaRequestDto();
        dto.setCodigo(codigo); dto.setStatus(status); dto.setUsuarioId(usuario.getIdUsuario().toString());
        dto.setCliente("Cliente " + codigo); dto.setClienteTelefone("11999990000");
        dto.setVeiculoTipo("Carro"); dto.setVeiculoPlaca("ABC1D23");
        dto.setPagamento("PIX"); dto.setPagamentoConfirmado("finalizada".equals(status));
        dto.setDesconto(0.0); dto.setItens(List.of(itens));
        return dto;
    }

    @Test
    void vendaPagaComProdutoEServicoPersisteUmaReceitaEUmaSaida() {
        Usuario u = usuario("pago");
        Produto p = produto("pago", 2);
        long receitasAntes = financeiro.count(), saidasAntes = saidas.count();
        VendaRequestDto dto = pedido("TESTE-H2-PAGO", u, "finalizada", itemProduto(p, 1), itemServico());
        dto.setDesconto(2.00);
        VendaResponseDto salvo = servico.registrarVenda(dto);
        assertEquals(u.getIdUsuario(), salvo.getUsuarioId());
        assertEquals(30.34, salvo.getValorTotal());
        assertEquals("ABC1D23", servico.obter(salvo.getId()).getVeiculoPlaca());
        assertEquals("Painel", salvo.getItens().get(1).getArea());
        assertEquals(1, produtos.findById(p.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(receitasAntes + 1, financeiro.count());
        assertEquals(saidasAntes + 1, saidas.count());
        u.setNome("Vendedor renomeado");
        usuarios.save(u);
        Produto alterado = produtos.findById(p.getIdProduto()).orElseThrow();
        alterado.setNome("Produto renomeado");
        produtos.save(alterado);
        VendaResponseDto historico = servico.obter(salvo.getId());
        assertEquals("Vendedor pago", historico.getUsuarioNome());
        assertEquals("Produto pago", historico.getItens().get(0).getNome());
        assertEquals(salvo.getId(), servico.registrarVenda(dto).getId());
        assertEquals(receitasAntes + 1, financeiro.count());
        assertEquals(saidasAntes + 1, saidas.count());
    }

    @Test
    void servicoIsoladoNaoAlteraEstoque() {
        Usuario u = usuario("servico");
        long saidasAntes = saidas.count();
        VendaResponseDto salvo = servico.registrarVenda(pedido("TESTE-H2-SERVICO", u, "finalizada", itemServico()));
        assertEquals(20.00, salvo.getValorTotal());
        assertNull(salvo.getItens().get(0).getProdutoId());
        assertEquals(saidasAntes, saidas.count());
    }

    @Test
    void pendenteEOrcamentoNaoGeramEfeitos() {
        Usuario u = usuario("pendente");
        Produto p = produto("pendente", 1);
        long receitasAntes = financeiro.count(), saidasAntes = saidas.count();
        VendaResponseDto pendente = servico.registrarVenda(pedido("TESTE-H2-PENDENTE", u, "aguardando_pagamento", itemProduto(p, 1)));
        VendaRequestDto orcamento = pedido("TESTE-H2-ORCAMENTO", u, "orcamento", itemServico());
        VendaResponseDto orcado = servico.registrarVenda(orcamento);
        orcamento.setCliente("Cliente atualizado");
        servico.atualizarRascunho(orcado.getId(), orcamento);
        assertEquals("Cliente atualizado", servico.obter(orcado.getId()).getClienteNome());
        assertEquals("aguardando_pagamento", servico.obter(pendente.getId()).getStatus());
        assertEquals(1, produtos.findById(p.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(receitasAntes, financeiro.count());
        assertEquals(saidasAntes, saidas.count());
    }

    @Test
    void descontoInvalidoFazRollbackDoEstoque() {
        Usuario u = usuario("rollback");
        Produto p = produto("rollback", 1);
        VendaRequestDto dto = pedido("TESTE-H2-ROLLBACK", u, "finalizada", itemProduto(p, 1));
        dto.setDesconto(99.0);
        assertThrows(ResponseStatusException.class, () -> servico.registrarVenda(dto));
        assertEquals(1, produtos.findById(p.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertTrue(vendas.findByCodigo("TESTE-H2-ROLLBACK").isEmpty());
    }

    @Test
    void rascunhoVazioPodeSerRetomadoEDescartado() {
        Usuario u = usuario("rascunho");
        long receitasAntes = financeiro.count();
        VendaRequestDto dto = pedido("TESTE-H2-RASCUNHO", u, "rascunho");
        VendaResponseDto salvo = servico.registrarVenda(dto);
        assertEquals(0, salvo.getItens().size());
        assertEquals("rascunho", servico.obter(salvo.getId()).getStatus());
        dto.setItens(List.of(itemServico()));
        servico.atualizarRascunho(salvo.getId(), dto);
        assertEquals(1, servico.obter(salvo.getId()).getItens().size());
        assertEquals(receitasAntes, financeiro.count());
        servico.descartarRascunho(salvo.getId(), u.getIdUsuario().toString());
        assertTrue(vendas.findById(salvo.getId()).isEmpty());
    }

    @Test
    void vendaPagaConverteOrcamentoNaMesmaTransacao() {
        Usuario u = usuario("conversao");
        VendaResponseDto orcamento = servico.registrarVenda(pedido("TESTE-H2-ORIGEM", u, "orcamento", itemServico()));
        VendaRequestDto paga = pedido("TESTE-H2-CONVERTIDA", u, "finalizada", itemServico());
        paga.setOrigemOrcamentoId(orcamento.getId());
        VendaResponseDto salva = servico.registrarVenda(paga);
        assertEquals("finalizada", salva.getStatus());
        assertTrue(vendas.findById(orcamento.getId()).isEmpty());
        assertTrue(vendas.findById(salva.getId()).isPresent());
    }

    @Test
    void confirmaPendenteNaMesmaVendaComEstoqueEReceitaUnicos() {
        Usuario vendedor = usuario("vendedor-pendente");
        Usuario caixa = usuario("caixa-pendente");
        Produto produto = produto("confirmacao", 2);
        long receitasAntes = financeiro.count(), saidasAntes = saidas.count();
        VendaRequestDto dto = pedido("TESTE-H2-CONFIRMACAO", vendedor, "aguardando_pagamento",
                itemProduto(produto, 1), itemServico());
        dto.setData(LocalDateTime.now().minusMonths(2));
        VendaResponseDto pendente = servico.registrarVenda(dto);
        assertEquals(2, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(receitasAntes, financeiro.count());
        assertEquals(saidasAntes, saidas.count());

        VendaResponseDto paga = servico.confirmarPagamento(pendente.getId(), caixa.getIdUsuario().toString());
        assertEquals(pendente.getId(), paga.getId());
        assertEquals("finalizada", paga.getStatus());
        assertTrue(paga.getPagamentoConfirmado());
        assertEquals(caixa.getIdUsuario(), paga.getUsuarioPagamentoId());
        assertNotNull(paga.getDataPagamento());
        assertEquals(1, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(receitasAntes + 1, financeiro.count());
        assertEquals(saidasAntes + 1, saidas.count());
        assertTrue(vendas.findPagasNoPeriodo(LocalDateTime.now().minusMinutes(5),
                LocalDateTime.now().plusMinutes(5)).stream().anyMatch(v -> v.getIdVenda().equals(paga.getId())));

        assertEquals(paga.getId(), servico.confirmarPagamento(pendente.getId(), caixa.getIdUsuario().toString()).getId());
        assertEquals(receitasAntes + 1, financeiro.count());
        assertEquals(saidasAntes + 1, saidas.count());
    }

    @Test
    void estoqueInsuficienteImpedeConfirmacaoSemAlterarVenda() {
        Usuario vendedor = usuario("insuficiente");
        Produto produto = produto("insuficiente", 1);
        long receitasAntes = financeiro.count(), saidasAntes = saidas.count();
        VendaResponseDto pendente = servico.registrarVenda(pedido("TESTE-H2-SEM-ESTOQUE",
                vendedor, "aguardando_pagamento", itemProduto(produto, 2)));
        assertThrows(ResponseStatusException.class,
                () -> servico.confirmarPagamento(pendente.getId(), vendedor.getIdUsuario().toString()));
        assertEquals("aguardando_pagamento", servico.obter(pendente.getId()).getStatus());
        assertNull(servico.obter(pendente.getId()).getDataPagamento());
        assertEquals(1, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(receitasAntes, financeiro.count());
        assertEquals(saidasAntes, saidas.count());
    }

    @Test
    void conversaoDeOrcamentoParaPendenteRemoveDuplicidadeSemEfeitos() {
        Usuario vendedor = usuario("orcamento-pendente");
        Produto produto = produto("orcamento-pendente", 1);
        long receitasAntes = financeiro.count(), saidasAntes = saidas.count();
        VendaResponseDto orcamento = servico.registrarVenda(pedido("TESTE-H2-ORC-PENDENTE",
                vendedor, "orcamento", itemProduto(produto, 1)));
        VendaRequestDto dto = pedido("TESTE-H2-CONVERTIDO-PENDENTE",
                vendedor, "aguardando_pagamento", itemProduto(produto, 1));
        dto.setOrigemOrcamentoId(orcamento.getId());
        VendaResponseDto pendente = servico.registrarVenda(dto);
        assertTrue(vendas.findById(orcamento.getId()).isEmpty());
        assertEquals("aguardando_pagamento", servico.obter(pendente.getId()).getStatus());
        assertEquals(1, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(receitasAntes, financeiro.count());
        assertEquals(saidasAntes, saidas.count());
    }

    @Test
    void validaParcelamentoNoBackend() {
        Usuario vendedor = usuario("parcelas");
        VendaRequestDto dto = pedido("TESTE-H2-PARCELAS", vendedor, "aguardando_pagamento", itemServico());
        dto.setPagamento("CREDITO 8X");
        dto.setParcelas(8);
        dto.setPagamentoComJuros(true);
        dto.setValorParcela(0.01);
        assertThrows(ResponseStatusException.class, () -> servico.registrarVenda(dto));
        assertTrue(vendas.findByCodigo("TESTE-H2-PARCELAS").isEmpty());
        dto.setValorParcela(null);
        VendaResponseDto pendente = servico.registrarVenda(dto);
        assertTrue(pendente.getPagamentoComJuros());
        assertEquals(8, pendente.getParcelas());
        assertTrue(pendente.getTotalCobrado() > pendente.getValorTotal());
        assertEquals("finalizada", servico.confirmarPagamento(pendente.getId(),
                vendedor.getIdUsuario().toString()).getStatus());
    }
}
