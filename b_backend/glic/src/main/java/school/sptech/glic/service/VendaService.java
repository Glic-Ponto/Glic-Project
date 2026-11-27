package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.ItemVendaRequestDto;
import school.sptech.glic.dto.VendaRequestDto;
import school.sptech.glic.dto.VendaResponseDto;
import school.sptech.glic.entity.ItemVenda;
import school.sptech.glic.entity.MovimentacaoFinanceira;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.entity.Servico;
import school.sptech.glic.entity.Usuario;
import school.sptech.glic.entity.Venda;
import school.sptech.glic.repository.MovimentacaoFinanceiraRepository;
import school.sptech.glic.repository.ProdutoRepository;
import school.sptech.glic.repository.UsuarioRepository;
import school.sptech.glic.repository.VendaRepository;
import school.sptech.glic.repository.ServicoRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class VendaService {

    private final VendaRepository vendaRepository;
    private final ProdutoRepository produtoRepository;
    private final UsuarioRepository usuarioRepository;
    private final MovimentacaoFinanceiraRepository movimentacaoRepository;
    private final ServicoRepository servicoRepository;

    public VendaService(
            VendaRepository vendaRepository,
            ProdutoRepository produtoRepository,
            UsuarioRepository usuarioRepository,
            MovimentacaoFinanceiraRepository movimentacaoRepository,
            ServicoRepository servicoRepository
    ) {
        this.vendaRepository = vendaRepository;
        this.produtoRepository = produtoRepository;
        this.usuarioRepository = usuarioRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.servicoRepository = servicoRepository;
    }

    public List<VendaResponseDto> listarVendas() {
        return vendaRepository.findAllByOrderByDataVendaDesc().stream().map(VendaResponseDto::new).toList();
    }

    @Transactional
    public VendaResponseDto registrarVenda(VendaRequestDto dto) {
        double subtotalVenda = 0.0;
        String status = dto.getStatus() == null || dto.getStatus().isBlank() ? "FINALIZADA" : dto.getStatus().trim().toUpperCase();
        if (!List.of("FINALIZADA", "ORCAMENTO").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status da operaÃ§Ã£o invÃ¡lido.");
        }
        boolean paga = "FINALIZADA".equals(status);
        String pagamento = dto.getPagamento() == null ? "" : dto.getPagamento().trim().toUpperCase();
        if (paga && !List.of("PIX", "DINHEIRO", "CARTAO_CREDITO", "CARTAO_DEBITO", "CARTAO", "CREDIARIO").contains(pagamento)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe uma forma de pagamento vÃ¡lida para a venda paga.");
        }
        if (!paga) pagamento = null;

        Venda venda = new Venda();
        venda.setDataVenda(dto.getData() != null ? dto.getData() : LocalDateTime.now());
        venda.setFormaPagamento(pagamento);
        venda.setStatus(status);
        venda.setClienteNome(normalizar(dto.getCliente()));
        venda.setClienteTelefone(normalizar(dto.getTelefoneCliente()));
        venda.setVeiculo(normalizar(dto.getVeiculo()));
        venda.setPlacaVeiculo(normalizar(dto.getPlaca()));
        venda.setTipoVeiculo(normalizar(dto.getTipoVeiculo()));
        venda.setAreaAplicacao(normalizar(dto.getAreaAplicacao()));
        venda.setObservacao(paga ? "Venda finalizada" : "OrÃ§amento aguardando aprovaÃ§Ã£o");

        Usuario responsavel = buscarUsuario(dto.getUsuarioId());
        venda.setUsuario(responsavel);

        java.util.Map<Produto, Integer> baixaEstoque = new java.util.LinkedHashMap<>();

        for (ItemVendaRequestDto itemDto : dto.getItens()) {
            int quantidade = itemDto.getQuantidade();
            ItemVenda item = new ItemVenda();
            item.setTipoVeiculo(itemDto.getTipoVeiculo());
            item.setAreaAplicacao(itemDto.getArea());
            item.setQuantidade(itemDto.getQuantidade());
            item.setPrecoUnitario(itemDto.getPreco());
            item.setDesconto(0.0);

            String nomeItem;
            String categoriaItem;
            if (itemDto.getServicoId() != null && !itemDto.getServicoId().isBlank()) {
                Servico servico = buscarServico(itemDto.getServicoId());
                if (!Boolean.TRUE.equals(servico.getAtivo())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O serviÃ§o " + servico.getNome() + " estÃ¡ indisponÃ­vel.");
                if (Math.round(itemDto.getPreco() * 100) != Math.round(servico.getPreco() * 100)) throw new ResponseStatusException(HttpStatus.CONFLICT, "O preÃ§o de " + servico.getNome() + " foi atualizado. Recarregue o catÃ¡logo.");
                item.setServico(servico);
                nomeItem = servico.getNome();
                categoriaItem = servico.getCategoria();
            } else {
                Produto produto = buscarProduto(itemDto);
                if (!Boolean.TRUE.equals(produto.getAtivo())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O produto " + produto.getNome() + " estÃ¡ indisponÃ­vel.");
                if (Math.round(itemDto.getPreco() * 100) != Math.round(produto.getPrecoVenda() * 100)) throw new ResponseStatusException(HttpStatus.CONFLICT, "O preÃ§o de " + produto.getNome() + " foi atualizado. Recarregue o catÃ¡logo.");
                item.setProduto(produto);
                baixaEstoque.merge(produto, quantidade, Integer::sum);
                nomeItem = produto.getNome();
                categoriaItem = produto.getCategoria();
            }
            item.setNomeItem(nomeItem);
            item.setCategoriaItem(categoriaItem);

            double subtotalItem = itemDto.getPreco() * quantidade;
            item.setSubtotal(subtotalItem);
            subtotalVenda += subtotalItem;

            venda.adicionarItem(item);
        }

        double desconto = dto.getDesconto() != null ? dto.getDesconto() : 0.0;
        if (desconto > subtotalVenda) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "O desconto não pode ser maior que o subtotal da venda."
            );
        }

        venda.setDesconto(desconto);
        venda.setValorTotal(subtotalVenda - desconto);

        if (paga) {
            baixaEstoque.forEach((produto, quantidade) -> {
                if (produto.getQuantidadeEstoque() < quantidade) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Estoque insuficiente para " + produto.getNome() + ".");
                }
                produto.setQuantidadeEstoque(produto.getQuantidadeEstoque() - quantidade);
            });
        }

        Venda salva = vendaRepository.save(venda);

        if (paga) {
            String codigoVenda = String.format("V-%04d", salva.getIdVenda());
            MovimentacaoFinanceira mov = new MovimentacaoFinanceira(
                    salva, "RECEITA", salva.getDataVenda(), "Venda " + codigoVenda,
                    salva.getFormaPagamento(), salva.getValorTotal(), "Vendas");
            movimentacaoRepository.save(mov);
        }

        return new VendaResponseDto(salva);
    }

    private Produto buscarProduto(ItemVendaRequestDto itemDto) {
        String idInformado = itemDto.getProdutoId();
        if (idInformado != null && !idInformado.isBlank()) {
            String idNumerico = idInformado.trim().replaceFirst("^[pP]-", "");
            try {
                return produtoRepository.findById(Integer.parseInt(idNumerico))
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto nÃ£o encontrado."));
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identificador do produto invÃ¡lido.");
            }
        }
        return produtoRepository.findFirstByNomeIgnoreCase(itemDto.getNome())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto nÃ£o encontrado no catÃ¡logo."));
    }

    private Servico buscarServico(String id) {
        try { return servicoRepository.findById(Integer.parseInt(id.replaceFirst("^[sS]-", "")))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ServiÃ§o nÃ£o encontrado no catÃ¡logo.")); }
        catch (NumberFormatException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identificador do serviÃ§o invÃ¡lido."); }
    }

    private Usuario buscarUsuario(String id) {
        if (id != null && !id.isBlank()) {
            try { return usuarioRepository.findById(Integer.parseInt(id)).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
            catch (NumberFormatException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED); }
        }
        return usuarioRepository.findAll().stream().findFirst().orElse(null);
    }

    private String normalizar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
