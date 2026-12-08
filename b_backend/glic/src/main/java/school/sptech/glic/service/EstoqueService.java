package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.*;
import school.sptech.glic.entity.*;
import school.sptech.glic.repository.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class EstoqueService {
    private final ProdutoRepository produtos;
    private final UsuarioRepository usuarios;
    private final EntradaEstoqueRepository entradas;
    private final SaidaEstoqueRepository saidas;
    private final AjusteEstoqueRepository ajustes;

    public EstoqueService(ProdutoRepository produtos, UsuarioRepository usuarios,
                          EntradaEstoqueRepository entradas, SaidaEstoqueRepository saidas,
                          AjusteEstoqueRepository ajustes) {
        this.produtos = produtos; this.usuarios = usuarios; this.entradas = entradas;
        this.saidas = saidas; this.ajustes = ajustes;
    }

    @Transactional(readOnly = true)
    public List<MovimentacaoEstoqueResponseDto> listar(Integer produtoId, String tipo, String busca) {
        if (produtoId != null && !produtos.existsById(produtoId)) throw naoEncontrado("Produto não encontrado.");
        String filtroTipo = tipo == null ? "" : tipo.trim().toUpperCase(Locale.ROOT);
        if (!filtroTipo.isEmpty() && !Set.of("ENTRADA", "SAIDA", "AJUSTE", "CADASTRO").contains(filtroTipo))
            throw invalido("Tipo de movimentação inválido.");
        List<MovimentacaoEstoqueResponseDto> historico = new ArrayList<>();
        (produtoId == null ? entradas.findAllByOrderByDataEntradaDesc() : entradas.findByProdutoIdProduto(produtoId))
                .forEach(item -> historico.add(new MovimentacaoEstoqueResponseDto(item)));
        (produtoId == null ? saidas.findAllByOrderByDataDesc() : saidas.findByProdutoIdProduto(produtoId))
                .forEach(item -> historico.add(new MovimentacaoEstoqueResponseDto(item)));
        (produtoId == null ? ajustes.findAllByOrderByDataDesc() : ajustes.findByProdutoIdProduto(produtoId))
                .forEach(item -> historico.add(new MovimentacaoEstoqueResponseDto(item)));
        String termo = busca == null ? "" : busca.trim().toLowerCase(Locale.ROOT);
        return historico.stream()
                .filter(item -> filtroTipo.isEmpty() || filtroTipo.equals(item.getTipo()))
                .filter(item -> termo.isEmpty() || String.join(" ",
                        Objects.toString(item.getProdutoNome(), ""), Objects.toString(item.getUsuarioNome(), ""),
                        Objects.toString(item.getMotivo(), ""), Objects.toString(item.getCodigoVenda(), ""))
                        .toLowerCase(Locale.ROOT).contains(termo))
                .sorted(Comparator.comparing(MovimentacaoEstoqueResponseDto::getData).reversed()
                        .thenComparing(MovimentacaoEstoqueResponseDto::getId, Comparator.reverseOrder()))
                .toList();
    }

    @Transactional
    public MovimentacaoEstoqueResponseDto registrarEntrada(EntradaEstoqueRequestDto dto) {
        String chave = chave(dto.getChaveOperacao());
        Optional<EntradaEstoque> anterior = entradas.findByChaveOperacao(chave);
        if (anterior.isPresent()) {
            if (!anterior.get().getProduto().getIdProduto().equals(dto.getProdutoId())) throw conflito("Chave já utilizada em outra entrada.");
            return new MovimentacaoEstoqueResponseDto(anterior.get());
        }
        Produto produto = produtoBloqueado(dto.getProdutoId());
        Usuario usuario = usuario(dto.getUsuarioId());
        if (dto.getQuantidade() == null || dto.getQuantidade() <= 0) throw invalido("Quantidade da entrada deve ser positiva.");
        validarPreco(dto.getPrecoUnitario());
        int novoSaldo = somar(produto.getQuantidadeEstoque(), dto.getQuantidade());
        EntradaEstoque entrada = new EntradaEstoque(produto, LocalDateTime.now(), dto.getQuantidade(),
                dto.getPrecoUnitario(), texto(dto.getFornecedor(), 100), texto(dto.getObservacao(), 200));
        entrada.setUsuario(usuario);
        entrada.setChaveOperacao(chave);
        produto.setQuantidadeEstoque(novoSaldo);
        return new MovimentacaoEstoqueResponseDto(entradas.saveAndFlush(entrada));
    }

    @Transactional
    public MovimentacaoEstoqueResponseDto registrarAjuste(AjusteEstoqueRequestDto dto) {
        String chave = chave(dto.getChaveOperacao());
        Optional<AjusteEstoque> anterior = ajustes.findByChaveOperacao(chave);
        if (anterior.isPresent()) {
            if (!anterior.get().getProduto().getIdProduto().equals(dto.getProdutoId())) throw conflito("Chave já utilizada em outro ajuste.");
            return new MovimentacaoEstoqueResponseDto(anterior.get());
        }
        Produto produto = produtoBloqueado(dto.getProdutoId());
        Usuario usuario = usuario(dto.getUsuarioId());
        return registrarAjusteInterno(produto, usuario, dto.getQuantidadeNova(), dto.getMotivo(), chave, "AJUSTE");
    }

    // Chamado pelo cadastro/edição do produto na mesma transação, após bloquear a linha existente.
    public void registrarSaldoDoCadastro(Produto produto, Integer novoSaldo, Integer usuarioId,
                                         String motivo, String chaveOperacao, boolean cadastro) {
        if (Objects.equals(produto.getQuantidadeEstoque(), novoSaldo)) return;
        String chave = chave(chaveOperacao);
        if (ajustes.findByChaveOperacao(chave).isPresent()) throw conflito("Esta mudança de quantidade já foi registrada. Recarregue o produto.");
        Usuario responsavel = usuario(usuarioId);
        String justificativa = cadastro ? "Estoque inicial no cadastro" : motivo;
        registrarAjusteInterno(produto, responsavel, novoSaldo, justificativa, chave,
                cadastro ? "CADASTRO" : "AJUSTE");
    }

    private MovimentacaoEstoqueResponseDto registrarAjusteInterno(Produto produto, Usuario usuario,
            Integer novoSaldo, String motivo, String chave, String tipo) {
        if (novoSaldo == null || novoSaldo < 0) throw invalido("A quantidade não pode ser negativa.");
        int anterior = produto.getQuantidadeEstoque();
        if (anterior == novoSaldo) throw invalido("Informe uma quantidade diferente do saldo atual.");
        String justificativa = texto(motivo, 200);
        if (justificativa == null || justificativa.isBlank()) throw invalido("Informe o motivo do ajuste.");
        AjusteEstoque ajuste = new AjusteEstoque(produto, usuario, LocalDateTime.now(), tipo,
                anterior, novoSaldo, justificativa, chave);
        produto.setQuantidadeEstoque(novoSaldo);
        return new MovimentacaoEstoqueResponseDto(ajustes.saveAndFlush(ajuste));
    }

    private Produto produtoBloqueado(Integer id) {
        return produtos.findByIdForUpdate(id).orElseThrow(() -> naoEncontrado("Produto não encontrado."));
    }
    private Usuario usuario(Integer id) {
        if (id == null) throw invalido("Informe o usuário responsável pela movimentação.");
        Usuario usuario = usuarios.findById(id).orElseThrow(() -> naoEncontrado("Usuário não encontrado."));
        if (!Boolean.TRUE.equals(usuario.getAtivo())) throw invalido("Usuário inativo.");
        return usuario;
    }
    private int somar(int saldo, int quantidade) {
        try { return Math.addExact(saldo, quantidade); }
        catch (ArithmeticException exception) { throw invalido("Quantidade excede o limite permitido."); }
    }
    private void validarPreco(Double valor) {
        if (valor == null || !Double.isFinite(valor) || valor < 0 || BigDecimal.valueOf(valor).scale() > 2 || valor > 99999999.99)
            throw invalido("Preço unitário inválido.");
    }
    private String chave(String valor) {
        if (valor == null || valor.isBlank() || valor.length() > 36) throw invalido("Chave da operação inválida.");
        return valor.trim();
    }
    private String texto(String valor, int limite) {
        if (valor == null || valor.isBlank()) return null;
        String limpo = valor.trim();
        if (limpo.length() > limite) throw invalido("Texto excede " + limite + " caracteres.");
        return limpo;
    }
    private ResponseStatusException invalido(String mensagem) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensagem); }
    private ResponseStatusException naoEncontrado(String mensagem) { return new ResponseStatusException(HttpStatus.NOT_FOUND, mensagem); }
    private ResponseStatusException conflito(String mensagem) { return new ResponseStatusException(HttpStatus.CONFLICT, mensagem); }
}
