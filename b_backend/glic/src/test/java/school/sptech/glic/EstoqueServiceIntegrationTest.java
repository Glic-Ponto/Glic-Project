package school.sptech.glic;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.*;
import school.sptech.glic.entity.*;
import school.sptech.glic.repository.*;
import school.sptech.glic.service.*;

import java.time.LocalDateTime;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class EstoqueServiceIntegrationTest {
    @Autowired private EstoqueService estoque;
    @Autowired private ProdutoService produtoService;
    @Autowired private ProdutoRepository produtos;
    @Autowired private UsuarioRepository usuarios;
    @Autowired private EntradaEstoqueRepository entradas;
    @Autowired private AjusteEstoqueRepository ajustes;

    @Test
    void entradaAtualizaSaldoHistoricoEChaveNaoDuplica() {
        Produto produto = produto(3);
        Usuario usuario = usuario();
        EntradaEstoqueRequestDto dto = entrada(produto, usuario, 4, "entrada-h2-1");
        var primeira = estoque.registrarEntrada(dto);
        assertEquals("ENTRADA", primeira.getTipo());
        assertEquals(usuario.getNome(), primeira.getUsuarioNome());
        assertEquals(primeira.getId(), estoque.registrarEntrada(dto).getId());
        assertEquals(7, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(1, entradas.findByProdutoIdProduto(produto.getIdProduto()).size());
        assertEquals(1, estoque.listar(produto.getIdProduto(), "ENTRADA", "Operador").size());
        assertTrue(estoque.listar(produto.getIdProduto(), "SAIDA", null).isEmpty());
    }

    @Test
    void ajustesPositivoENegativoPreservamSaldoEAutoria() {
        Produto produto = produto(5);
        Usuario usuario = usuario();
        var positivo = estoque.registrarAjuste(ajuste(produto, usuario, 9, "ajuste-h2-1"));
        var negativo = estoque.registrarAjuste(ajuste(produto, usuario, 2, "ajuste-h2-2"));
        assertEquals(4, positivo.getQuantidade());
        assertEquals(-7, negativo.getQuantidade());
        assertEquals(9, negativo.getSaldoAnterior());
        assertEquals(2, negativo.getSaldoPosterior());
        assertEquals(2, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(2, ajustes.findByProdutoIdProduto(produto.getIdProduto()).size());
        assertEquals(2, estoque.listar(produto.getIdProduto(), "AJUSTE", "contagem").size());
    }

    @Test
    void quantidadeInvalidaMotivoAusenteEChaveRepetidaNaoAlteramSaldo() {
        Produto produto = produto(5);
        Usuario usuario = usuario();
        assertThrows(ResponseStatusException.class,
                () -> estoque.registrarAjuste(ajuste(produto, usuario, -1, "invalido-h2")));
        AjusteEstoqueRequestDto semMotivo = ajuste(produto, usuario, 4, "sem-motivo-h2");
        semMotivo.setMotivo(" ");
        assertThrows(ResponseStatusException.class, () -> estoque.registrarAjuste(semMotivo));
        EntradaEstoqueRequestDto entradaInvalida = entrada(produto, usuario, 1, "preco-invalido-h2");
        entradaInvalida.setPrecoUnitario(-1.0);
        assertThrows(ResponseStatusException.class, () -> estoque.registrarEntrada(entradaInvalida));
        var valido = ajuste(produto, usuario, 4, "valido-h2");
        var resultado = estoque.registrarAjuste(valido);
        assertEquals(resultado.getId(), estoque.registrarAjuste(valido).getId());
        assertEquals(4, produtos.findById(produto.getIdProduto()).orElseThrow().getQuantidadeEstoque());
        assertEquals(1, ajustes.findByProdutoIdProduto(produto.getIdProduto()).size());
        assertTrue(entradas.findByProdutoIdProduto(produto.getIdProduto()).isEmpty());
    }

    @Test
    void edicaoDeProdutoRegistraQuantidadeMasNaoMetadadosEImagemPersiste() {
        Usuario usuario = usuario();
        ProdutoRequestDto cadastro = pedidoProduto(usuario, 2, "cadastro-h2");
        cadastro.setImagem("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB");
        ProdutoResponseDto salvo = produtoService.cadastrar(cadastro);
        assertEquals(1, ajustes.findByProdutoIdProduto(salvo.getId()).size());
        assertEquals("CADASTRO", estoque.listar(salvo.getId(), null, null).getFirst().getTipo());
        ProdutoRequestDto edicao = pedidoProduto(usuario, 2, "metadados-h2");
        edicao.setFornecedor("Outro fornecedor");
        edicao.setImagem(cadastro.getImagem());
        produtoService.atualizar(salvo.getId(), edicao);
        assertEquals(1, ajustes.findByProdutoIdProduto(salvo.getId()).size());
        edicao.setQuantidade(5);
        edicao.setMotivoAjuste("Inventário físico");
        edicao.setChaveOperacao("edicao-h2");
        ProdutoResponseDto alterado = produtoService.atualizar(salvo.getId(), edicao);
        assertEquals(5, alterado.getQuantidade());
        assertEquals(2, ajustes.findByProdutoIdProduto(salvo.getId()).size());
        assertEquals(cadastro.getImagem(), produtoService.buscar(salvo.getId()).getImagem());
    }

    @Test
    void falhaNaEdicaoDeQuantidadeNaoPersisteMetadadosNemMovimento() {
        Produto produto = produto(4);
        Usuario usuario = usuario();
        ProdutoRequestDto dto = pedidoProduto(usuario, 1, "falha-h2");
        dto.setNome("Nome que não deve persistir");
        dto.setMotivoAjuste(" ");
        assertThrows(ResponseStatusException.class, () -> produtoService.atualizar(produto.getIdProduto(), dto));
        Produto doBanco = produtos.findById(produto.getIdProduto()).orElseThrow();
        assertEquals(4, doBanco.getQuantidadeEstoque());
        assertNotEquals("Nome que não deve persistir", doBanco.getNome());
        assertTrue(ajustes.findByProdutoIdProduto(produto.getIdProduto()).isEmpty());
    }

    private Usuario usuario() {
        return usuarios.save(new Usuario("Operador Estoque", UUID.randomUUID() + "@teste.local", "teste", "FUNCIONARIO", true, LocalDateTime.now()));
    }
    private Produto produto(int saldo) {
        return produtos.save(new Produto("Produto " + UUID.randomUUID(), "", "Teste", "Marca", "Fornecedor", 12.50, saldo, 2, "un.", null, true));
    }
    private EntradaEstoqueRequestDto entrada(Produto produto, Usuario usuario, int quantidade, String chave) {
        var dto = new EntradaEstoqueRequestDto();
        dto.setProdutoId(produto.getIdProduto()); dto.setUsuarioId(usuario.getIdUsuario());
        dto.setQuantidade(quantidade); dto.setPrecoUnitario(5.25); dto.setChaveOperacao(chave);
        dto.setObservacao("Reposição de teste"); return dto;
    }
    private AjusteEstoqueRequestDto ajuste(Produto produto, Usuario usuario, int saldo, String chave) {
        var dto = new AjusteEstoqueRequestDto();
        dto.setProdutoId(produto.getIdProduto()); dto.setUsuarioId(usuario.getIdUsuario());
        dto.setQuantidadeNova(saldo); dto.setMotivo("Contagem física"); dto.setChaveOperacao(chave); return dto;
    }
    private ProdutoRequestDto pedidoProduto(Usuario usuario, int saldo, String chave) {
        var dto = new ProdutoRequestDto();
        dto.setNome("Produto formulário"); dto.setCategoria("Teste"); dto.setMarca("Marca");
        dto.setFornecedor("Fornecedor"); dto.setPreco(12.50); dto.setQuantidade(saldo);
        dto.setMinimo(1); dto.setUnidade("un."); dto.setUsuarioId(usuario.getIdUsuario());
        dto.setChaveOperacao(chave); return dto;
    }
}
