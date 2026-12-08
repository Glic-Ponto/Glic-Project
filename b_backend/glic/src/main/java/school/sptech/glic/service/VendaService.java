package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.ClienteDto;
import school.sptech.glic.dto.ItemVendaRequestDto;
import school.sptech.glic.dto.PagamentoDto;
import school.sptech.glic.dto.VeiculoDto;
import school.sptech.glic.dto.VendaRequestDto;
import school.sptech.glic.dto.VendaResponseDto;
import school.sptech.glic.entity.Cliente;
import school.sptech.glic.entity.ItemVenda;
import school.sptech.glic.entity.MovimentacaoEstoque;
import school.sptech.glic.entity.MovimentacaoFinanceira;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.entity.Usuario;
import school.sptech.glic.entity.Veiculo;
import school.sptech.glic.entity.Venda;
import school.sptech.glic.repository.ClienteRepository;
import school.sptech.glic.repository.MovimentacaoEstoqueRepository;
import school.sptech.glic.repository.MovimentacaoFinanceiraRepository;
import school.sptech.glic.repository.ProdutoRepository;
import school.sptech.glic.repository.UsuarioRepository;
import school.sptech.glic.repository.VeiculoRepository;
import school.sptech.glic.repository.VendaRepository;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class VendaService {

    private static final Set<String> FORMAS_PAGAMENTO = Set.of("PIX", "CREDITO", "DEBITO", "DINHEIRO");
    private static final Set<String> PERFIS_VENDA = Set.of("FUNCIONARIO", "GERENTE", "ADMIN");

    private final VendaRepository vendaRepository;
    private final ProdutoRepository produtoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ClienteRepository clienteRepository;
    private final VeiculoRepository veiculoRepository;
    private final MovimentacaoFinanceiraRepository movimentacaoFinanceiraRepository;
    private final MovimentacaoEstoqueRepository movimentacaoEstoqueRepository;

    public VendaService(
            VendaRepository vendaRepository,
            ProdutoRepository produtoRepository,
            UsuarioRepository usuarioRepository,
            ClienteRepository clienteRepository,
            VeiculoRepository veiculoRepository,
            MovimentacaoFinanceiraRepository movimentacaoFinanceiraRepository,
            MovimentacaoEstoqueRepository movimentacaoEstoqueRepository
    ) {
        this.vendaRepository = vendaRepository;
        this.produtoRepository = produtoRepository;
        this.usuarioRepository = usuarioRepository;
        this.clienteRepository = clienteRepository;
        this.veiculoRepository = veiculoRepository;
        this.movimentacaoFinanceiraRepository = movimentacaoFinanceiraRepository;
        this.movimentacaoEstoqueRepository = movimentacaoEstoqueRepository;
    }

    // ---------- Consulta ----------

    @Transactional(readOnly = true)
    public List<VendaResponseDto> listar(String status) {
        String filtro = status == null || status.isBlank() ? null : status.trim().toUpperCase();
        return vendaRepository.findAllByOrderByDataVendaDesc().stream()
                .filter(venda -> filtro == null || filtro.equals(venda.getStatusEfetivo()))
                .map(VendaResponseDto::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public VendaResponseDto buscar(Integer id) {
        return new VendaResponseDto(encontrar(id));
    }

    // ---------- Venda ----------

    /**
     * Registra uma venda finalizada: grava cliente, veículo, itens (produtos e serviços),
     * baixa o estoque dos produtos e, se o pagamento foi recebido, gera a receita.
     * Se vier orcamentoId, o orçamento é transformado nesta venda.
     */
    @Transactional
    public VendaResponseDto registrarVenda(VendaRequestDto dto) {
        if (dto.getCodigoOperacao() != null && !dto.getCodigoOperacao().isBlank()) {
            var existente = vendaRepository.findByCodigoOperacao(dto.getCodigoOperacao().trim());
            if (existente.isPresent()) return new VendaResponseDto(existente.get());
        }

        Usuario usuario = encontrarVendedor(dto.getUsuarioId());
        PagamentoDto pagamento = dto.getPagamento();
        if (pagamento == null) throw erro(HttpStatus.BAD_REQUEST, "Informe o pagamento da venda.");
        String forma = pagamento.getForma().trim().toUpperCase();
        if (!FORMAS_PAGAMENTO.contains(forma)) throw erro(HttpStatus.BAD_REQUEST, "Forma de pagamento inválida. Use PIX, CREDITO, DEBITO ou DINHEIRO.");

        Venda venda;
        if (dto.getOrcamentoId() != null) {
            venda = encontrar(dto.getOrcamentoId());
            if (!venda.isOrcamento()) throw erro(HttpStatus.CONFLICT, "Este orçamento já foi transformado em venda.");
            venda.getItens().clear();
        } else {
            venda = new Venda();
        }

        LocalDateTime agora = LocalDateTime.now();
        venda.setCodigoOperacao(dto.getCodigoOperacao() != null && !dto.getCodigoOperacao().isBlank() ? dto.getCodigoOperacao().trim() : null);
        venda.setUsuario(usuario);
        venda.setStatus(Venda.STATUS_FINALIZADA);
        venda.setDataVenda(agora);
        preencherDados(venda, dto, true);

        boolean credito = "CREDITO".equals(forma);
        int parcelas = credito && pagamento.getParcelas() != null ? pagamento.getParcelas() : 1;
        double totalCobrado = credito && pagamento.getTotalCobrado() != null ? arredondar(pagamento.getTotalCobrado()) : venda.getValorTotal();
        if (centavos(totalCobrado) < centavos(venda.getValorTotal())) {
            throw erro(HttpStatus.BAD_REQUEST, "O total cobrado não pode ser menor que o total da venda.");
        }
        boolean confirmado = Boolean.TRUE.equals(pagamento.getConfirmado());

        venda.setFormaPagamento(forma);
        venda.setParcelas(parcelas);
        venda.setTotalCobrado(totalCobrado);
        venda.setValorParcela(credito && pagamento.getValorParcela() != null ? arredondar(pagamento.getValorParcela()) : arredondar(totalCobrado / parcelas));
        venda.setComJuros(credito && Boolean.TRUE.equals(pagamento.getComJuros()));
        venda.setStatusPagamento(confirmado ? Venda.PAGAMENTO_PAGO : Venda.PAGAMENTO_AGUARDANDO);
        venda.setDataPagamento(confirmado ? agora : null);

        Venda salva = vendaRepository.save(venda);
        baixarEstoque(salva, agora);
        if (confirmado) registrarReceita(salva);
        return new VendaResponseDto(salva);
    }

    /** Confirma o recebimento de uma venda que estava aguardando pagamento e gera a receita. */
    @Transactional
    public VendaResponseDto registrarPagamento(Integer id) {
        Venda venda = encontrar(id);
        if (venda.isOrcamento()) throw erro(HttpStatus.CONFLICT, "Orçamentos não recebem pagamento. Finalize a venda primeiro.");
        if (Venda.PAGAMENTO_PAGO.equals(venda.getStatusPagamentoEfetivo())) throw erro(HttpStatus.CONFLICT, "O pagamento desta venda já foi registrado.");
        venda.setStatusPagamento(Venda.PAGAMENTO_PAGO);
        venda.setDataPagamento(LocalDateTime.now());
        Venda salva = vendaRepository.save(venda);
        registrarReceita(salva);
        return new VendaResponseDto(salva);
    }

    // ---------- Orçamento ----------

    /** Cria (id nulo) ou atualiza um orçamento. Orçamento não baixa estoque nem gera receita. */
    @Transactional
    public VendaResponseDto salvarOrcamento(Integer id, VendaRequestDto dto) {
        Usuario usuario = encontrarVendedor(dto.getUsuarioId());
        Venda orcamento;
        if (id != null) {
            orcamento = encontrar(id);
            if (!orcamento.isOrcamento()) throw erro(HttpStatus.CONFLICT, "Somente orçamentos podem ser alterados.");
            orcamento.getItens().clear();
        } else {
            orcamento = new Venda();
        }
        orcamento.setUsuario(usuario);
        orcamento.setStatus(Venda.STATUS_ORCAMENTO);
        orcamento.setDataVenda(LocalDateTime.now());
        orcamento.setStatusPagamento(null);
        orcamento.setFormaPagamento(null);
        preencherDados(orcamento, dto, false);
        return new VendaResponseDto(vendaRepository.save(orcamento));
    }

    @Transactional
    public void excluirOrcamento(Integer id) {
        Venda orcamento = encontrar(id);
        if (!orcamento.isOrcamento()) throw erro(HttpStatus.CONFLICT, "Somente orçamentos podem ser excluídos.");
        vendaRepository.delete(orcamento);
    }

    // ---------- Apoio ----------

    private void preencherDados(Venda venda, VendaRequestDto dto, boolean conferirPreco) {
        Cliente cliente = resolverCliente(dto.getCliente());
        venda.setCliente(cliente);
        venda.setVeiculo(resolverVeiculo(dto.getVeiculo(), cliente));
        venda.setObservacao(textoOpcional(dto.getObservacao()));

        long subtotal = 0;
        for (ItemVendaRequestDto itemDto : dto.getItens()) {
            ItemVenda item = montarItem(itemDto, conferirPreco);
            subtotal += centavos(item.getSubtotal());
            venda.adicionarItem(item);
        }
        long desconto = centavos(dto.getDesconto() != null ? dto.getDesconto() : 0.0);
        if (desconto > subtotal) throw erro(HttpStatus.BAD_REQUEST, "O desconto não pode ser maior que o subtotal da venda.");
        venda.setSubtotal(subtotal / 100.0);
        venda.setDesconto(desconto / 100.0);
        venda.setValorTotal((subtotal - desconto) / 100.0);
    }

    private ItemVenda montarItem(ItemVendaRequestDto dto, boolean conferirPreco) {
        String tipo = dto.getTipo().trim().toUpperCase();
        ItemVenda item = new ItemVenda();
        item.setQuantidade(dto.getQuantidade());
        item.setDesconto(0.0);

        if (ItemVenda.TIPO_PRODUTO.equals(tipo)) {
            if (dto.getProdutoId() == null) throw erro(HttpStatus.BAD_REQUEST, "Informe o produto do item.");
            Produto produto = produtoRepository.findById(dto.getProdutoId())
                    .filter(p -> !Boolean.FALSE.equals(p.getAtivo()))
                    .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "Um dos produtos não está mais disponível no estoque."));
            if (conferirPreco && centavos(produto.getPrecoVenda()) != centavos(dto.getPreco())) {
                throw erro(HttpStatus.CONFLICT, "O preço de " + produto.getNome() + " mudou. Remova e adicione o produto novamente.");
            }
            item.setTipo(ItemVenda.TIPO_PRODUTO);
            item.setProduto(produto);
            item.setDescricao(produto.getNome());
        } else if (ItemVenda.TIPO_SERVICO.equals(tipo)) {
            String descricao = textoOpcional(dto.getDescricao());
            if (descricao == null) throw erro(HttpStatus.BAD_REQUEST, "Informe a descrição do serviço.");
            item.setTipo(ItemVenda.TIPO_SERVICO);
            item.setDescricao(descricao);
            item.setArea(textoOpcional(dto.getArea()));
            item.setTipoVeiculo(textoOpcional(dto.getTipoVeiculo()));
        } else {
            throw erro(HttpStatus.BAD_REQUEST, "Tipo de item inválido. Use PRODUTO ou SERVICO.");
        }

        double preco = arredondar(dto.getPreco());
        item.setPrecoUnitario(preco);
        item.setSubtotal(centavos(preco) * dto.getQuantidade() / 100.0);
        return item;
    }

    private void baixarEstoque(Venda venda, LocalDateTime data) {
        Map<Produto, Integer> porProduto = new LinkedHashMap<>();
        for (ItemVenda item : venda.getItens()) {
            if (item.getProduto() != null) porProduto.merge(item.getProduto(), item.getQuantidade(), Integer::sum);
        }
        for (Map.Entry<Produto, Integer> entrada : porProduto.entrySet()) {
            Produto produto = entrada.getKey();
            int disponivel = produto.getQuantidadeEstoque() != null ? produto.getQuantidadeEstoque() : 0;
            if (disponivel < entrada.getValue()) {
                throw erro(HttpStatus.CONFLICT, "Estoque insuficiente para " + produto.getNome() + " (disponível: " + disponivel + ").");
            }
        }
        for (Map.Entry<Produto, Integer> entrada : porProduto.entrySet()) {
            Produto produto = entrada.getKey();
            produto.setQuantidadeEstoque(produto.getQuantidadeEstoque() - entrada.getValue());
            produtoRepository.save(produto);
            movimentacaoEstoqueRepository.save(new MovimentacaoEstoque(
                    produto, venda, MovimentacaoEstoque.SAIDA_VENDA, -entrada.getValue(), data, "Venda " + numero(venda)));
        }
    }

    private void registrarReceita(Venda venda) {
        movimentacaoFinanceiraRepository.save(new MovimentacaoFinanceira(
                venda,
                "RECEITA",
                venda.getDataPagamento() != null ? venda.getDataPagamento() : venda.getDataVenda(),
                "Venda " + numero(venda),
                venda.getFormaPagamento(),
                venda.getValorTotal(),
                "Vendas"
        ));
    }

    private Cliente resolverCliente(ClienteDto dto) {
        if (dto == null) return null;
        String nome = textoOpcional(dto.getNome());
        String telefone = textoOpcional(dto.getTelefone());
        if (nome == null && telefone == null) return null;
        Cliente cliente = telefone != null
                ? clienteRepository.findFirstByTelefone(telefone).orElseGet(() -> new Cliente(nome, telefone))
                : clienteRepository.findFirstByNomeIgnoreCaseAndTelefoneIsNull(nome).orElseGet(() -> new Cliente(nome, null));
        if (nome != null) cliente.setNome(nome);
        return clienteRepository.save(cliente);
    }

    private Veiculo resolverVeiculo(VeiculoDto dto, Cliente cliente) {
        if (dto == null) return null;
        String placa = textoOpcional(dto.getPlaca());
        String modelo = textoOpcional(dto.getModelo());
        String tipo = textoOpcional(dto.getTipo());
        String ano = textoOpcional(dto.getAno());
        String cor = textoOpcional(dto.getCor());
        if (placa == null && modelo == null && tipo == null && ano == null && cor == null) return null;
        Veiculo veiculo = placa != null
                ? veiculoRepository.findFirstByPlacaIgnoreCase(placa).orElseGet(Veiculo::new)
                : new Veiculo();
        veiculo.setPlaca(placa != null ? placa.toUpperCase() : null);
        if (modelo != null) veiculo.setModelo(modelo);
        if (tipo != null) veiculo.setTipo(tipo);
        if (ano != null) veiculo.setAno(ano);
        if (cor != null) veiculo.setCor(cor);
        if (cliente != null) veiculo.setCliente(cliente);
        return veiculoRepository.save(veiculo);
    }

    private Usuario encontrarVendedor(Integer usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "Usuário não encontrado."));
        if (Boolean.FALSE.equals(usuario.getAtivo()) || !PERFIS_VENDA.contains(usuario.getPerfil())) {
            throw erro(HttpStatus.FORBIDDEN, "Somente funcionários e gestores ativos podem registrar vendas.");
        }
        return usuario;
    }

    private Venda encontrar(Integer id) {
        return vendaRepository.findById(id).orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "Venda não encontrada."));
    }

    private static String numero(Venda venda) {
        return String.format("#%04d", venda.getIdVenda());
    }

    private static String textoOpcional(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

    private static long centavos(Double valor) {
        return Math.round((valor != null ? valor : 0.0) * 100);
    }

    private static double arredondar(Double valor) {
        return centavos(valor) / 100.0;
    }

    private static ResponseStatusException erro(HttpStatus status, String mensagem) {
        return new ResponseStatusException(status, mensagem);
    }
}
