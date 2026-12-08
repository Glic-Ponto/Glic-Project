package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.EntradaEstoqueRequestDto;
import school.sptech.glic.dto.MovimentacaoEstoqueResponseDto;
import school.sptech.glic.dto.ProdutoRequestDto;
import school.sptech.glic.dto.ProdutoResponseDto;
import school.sptech.glic.entity.EntradaEstoque;
import school.sptech.glic.entity.MovimentacaoEstoque;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.repository.EntradaEstoqueRepository;
import school.sptech.glic.repository.MovimentacaoEstoqueRepository;
import school.sptech.glic.repository.ProdutoRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ProdutoService {

    private final ProdutoRepository produtoRepository;
    private final MovimentacaoEstoqueRepository movimentacaoEstoqueRepository;
    private final EntradaEstoqueRepository entradaEstoqueRepository;

    public ProdutoService(
            ProdutoRepository produtoRepository,
            MovimentacaoEstoqueRepository movimentacaoEstoqueRepository,
            EntradaEstoqueRepository entradaEstoqueRepository
    ) {
        this.produtoRepository = produtoRepository;
        this.movimentacaoEstoqueRepository = movimentacaoEstoqueRepository;
        this.entradaEstoqueRepository = entradaEstoqueRepository;
    }

    /** Lista somente os produtos ativos; produtos desativados continuam no histórico de vendas. */
    @Transactional(readOnly = true)
    public List<ProdutoResponseDto> listar() {
        return produtoRepository.findByAtivoTrueOrderByNomeAsc().stream().map(ProdutoResponseDto::new).toList();
    }

    @Transactional(readOnly = true)
    public ProdutoResponseDto buscar(Integer id) {
        return new ProdutoResponseDto(encontrar(id));
    }

    @Transactional
    public ProdutoResponseDto cadastrar(ProdutoRequestDto dto) {
        Produto produto = new Produto();
        aplicar(dto, produto);
        produto.setAtivo(true);
        Produto salvo = produtoRepository.save(produto);
        if (salvo.getQuantidadeEstoque() > 0) {
            registrarMovimentacao(salvo, MovimentacaoEstoque.AJUSTE, salvo.getQuantidadeEstoque(), "Estoque inicial no cadastro");
        }
        return new ProdutoResponseDto(salvo);
    }

    /** Atualiza o produto; se a quantidade mudar, registra um ajuste de estoque. */
    @Transactional
    public ProdutoResponseDto atualizar(Integer id, ProdutoRequestDto dto) {
        Produto produto = encontrar(id);
        int quantidadeAnterior = produto.getQuantidadeEstoque() != null ? produto.getQuantidadeEstoque() : 0;
        aplicar(dto, produto);
        Produto salvo = produtoRepository.save(produto);
        int diferenca = salvo.getQuantidadeEstoque() - quantidadeAnterior;
        if (diferenca != 0) {
            registrarMovimentacao(salvo, MovimentacaoEstoque.AJUSTE, diferenca, "Ajuste manual na edição do produto");
        }
        return new ProdutoResponseDto(salvo);
    }

    /** Desativa o produto (não apaga, para preservar o histórico das vendas). */
    @Transactional
    public void desativar(Integer id) {
        Produto produto = encontrar(id);
        produto.setAtivo(false);
        produtoRepository.save(produto);
    }

    @Transactional(readOnly = true)
    public List<MovimentacaoEstoqueResponseDto> listarMovimentacoes(Integer id) {
        encontrar(id);
        return movimentacaoEstoqueRepository.findByProdutoIdProdutoOrderByDataMovimentacaoDescIdMovimentacaoEstoqueDesc(id).stream()
                .map(MovimentacaoEstoqueResponseDto::new)
                .toList();
    }

    /** Registra a entrada de mercadoria: soma ao estoque, grava a entrada e a movimentação. */
    @Transactional
    public ProdutoResponseDto registrarEntrada(Integer id, EntradaEstoqueRequestDto dto) {
        Produto produto = encontrar(id);
        String fornecedor = normalizarOpcional(dto.getFornecedor());
        String observacao = normalizarOpcional(dto.getObservacao());
        LocalDateTime agora = LocalDateTime.now();
        entradaEstoqueRepository.save(new EntradaEstoque(
                produto, agora, dto.getQuantidade(), dto.getPrecoUnitario(),
                fornecedor != null ? fornecedor : produto.getFornecedor(), observacao));
        produto.setQuantidadeEstoque(produto.getQuantidadeEstoque() + dto.getQuantidade());
        Produto salvo = produtoRepository.save(produto);
        registrarMovimentacao(salvo, MovimentacaoEstoque.ENTRADA, dto.getQuantidade(), observacao != null ? observacao : "Entrada de mercadoria");
        return new ProdutoResponseDto(salvo);
    }

    private void registrarMovimentacao(Produto produto, String tipo, int quantidade, String observacao) {
        movimentacaoEstoqueRepository.save(new MovimentacaoEstoque(produto, null, tipo, quantidade, LocalDateTime.now(), observacao));
    }

    private Produto encontrar(Integer id) {
        return produtoRepository.findById(id)
                .filter(produto -> !Boolean.FALSE.equals(produto.getAtivo()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado."));
    }

    private void aplicar(ProdutoRequestDto dto, Produto produto) {
        produto.setNome(dto.getNome().trim());
        produto.setCategoria(dto.getCategoria().trim());
        produto.setMarca(dto.getMarca().trim());
        produto.setFornecedor(normalizarOpcional(dto.getFornecedor()));
        produto.setQuantidadeEstoque(dto.getQuantidade());
        produto.setPrecoVenda(dto.getPreco());
        produto.setEstoqueMinimo(dto.getMinimo());
        produto.setUnidade(dto.getUnidade().trim());
        produto.setImagem(normalizarOpcional(dto.getImagem()));
    }

    private String normalizarOpcional(String valor) {
        if (valor == null || valor.isBlank()) return null;
        return valor.trim();
    }
}
