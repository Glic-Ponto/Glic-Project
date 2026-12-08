package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.*;
import school.sptech.glic.entity.*;
import school.sptech.glic.repository.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class VendaService {
    private final VendaRepository vendas;
    private final ProdutoRepository produtos;
    private final UsuarioRepository usuarios;
    private final MovimentacaoFinanceiraRepository financeiro;
    private final SaidaEstoqueRepository saidas;

    public VendaService(VendaRepository vendas, ProdutoRepository produtos, UsuarioRepository usuarios,
                        MovimentacaoFinanceiraRepository financeiro, SaidaEstoqueRepository saidas) {
        this.vendas = vendas; this.produtos = produtos; this.usuarios = usuarios;
        this.financeiro = financeiro; this.saidas = saidas;
    }

    @Transactional(readOnly = true)
    public List<VendaResponseDto> listarVendas() {
        return vendas.findAllByOrderByDataVendaDesc().stream().map(VendaResponseDto::new).toList();
    }

    @Transactional(readOnly = true)
    public VendaResponseDto obter(Integer id) {
        return new VendaResponseDto(vendas.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Venda não encontrada.")));
    }

    @Transactional
    public VendaResponseDto confirmarPagamento(Integer id, String usuarioId) {
        Usuario responsavel = validarUsuario(usuarioId);
        Venda venda = vendas.findByIdForUpdate(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Venda não encontrada."));
        if ("finalizada".equals(venda.getStatus()) && Boolean.TRUE.equals(venda.getPagamentoConfirmado()))
            return new VendaResponseDto(venda);
        if (!"aguardando_pagamento".equals(venda.getStatus()) || Boolean.TRUE.equals(venda.getPagamentoConfirmado()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A venda não está aguardando pagamento.");
        validarPagamento(venda);
        venda.setStatus("finalizada");
        venda.setPagamentoConfirmado(true);
        venda.setDataPagamento(LocalDateTime.now());
        venda.setUsuarioPagamento(responsavel);
        efetivarPagamento(venda, responsavel, new HashMap<>());
        return new VendaResponseDto(vendas.saveAndFlush(venda));
    }

    @Transactional
    public VendaResponseDto registrarVenda(VendaRequestDto dto) {
        String codigo = texto(dto.getCodigo(), 36);
        if (codigo == null || codigo.isBlank()) throw erro("Código da operação obrigatório.");
        var anterior = vendas.findByCodigo(codigo);
        if (anterior.isPresent()) {
            Venda salvo = anterior.get();
            if (!salvo.getUsuario().getIdUsuario().toString().equals(dto.getUsuarioId()) ||
                    !Objects.equals(salvo.getStatus(), dto.getStatus()))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Código já utilizado por outra operação.");
            return new VendaResponseDto(salvo);
        }
        return persistir(dto, null, codigo);
    }

    @Transactional
    public VendaResponseDto atualizarRascunho(Integer id, VendaRequestDto dto) {
        Venda anterior = vendas.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rascunho não encontrado."));
        if (!rascunho(anterior)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Apenas orçamentos e rascunhos podem ser editados.");
        if (!anterior.getUsuario().getIdUsuario().toString().equals(dto.getUsuarioId())) throw erro("Vendedor diferente do original.");
        return persistir(dto, anterior, anterior.getCodigo());
    }

    @Transactional
    public void descartarRascunho(Integer id, String usuarioId) {
        Venda anterior = vendas.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rascunho não encontrado."));
        if (!rascunho(anterior)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Uma venda registrada não pode ser descartada.");
        if (!anterior.getUsuario().getIdUsuario().toString().equals(usuarioId)) throw erro("Vendedor diferente do original.");
        vendas.delete(anterior);
    }

    private boolean rascunho(Venda venda) {
        return "orcamento".equals(venda.getStatus()) || "rascunho".equals(venda.getStatus());
    }

    private VendaResponseDto persistir(VendaRequestDto dto, Venda anterior, String codigo) {
        String status = dto.getStatus();
        if (!List.of("finalizada", "aguardando_pagamento", "orcamento", "rascunho").contains(status))
            throw erro("Status da operação inválido.");
        boolean paga = "finalizada".equals(status);
        if (paga != Boolean.TRUE.equals(dto.getPagamentoConfirmado()))
            throw erro("Estado do pagamento incompatível com o status.");
        if (paga || "aguardando_pagamento".equals(status)) {
            String forma = dto.getPagamento();
            if (forma == null || !forma.matches("PIX|DINHEIRO|DEBITO|CREDITO( [1-9][0-9]?X)?"))
                throw erro("Forma de pagamento inválida.");
        }
        Usuario usuario = validarUsuario(dto.getUsuarioId());
        Integer idUsuario = usuario.getIdUsuario();
        Venda origemOrcamento = null;
        if ((paga || "aguardando_pagamento".equals(status)) && dto.getOrigemOrcamentoId() != null) {
            origemOrcamento = vendas.findByIdForUpdate(dto.getOrigemOrcamentoId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Orçamento de origem não encontrado."));
            if (!rascunho(origemOrcamento) || !origemOrcamento.getUsuario().getIdUsuario().equals(idUsuario))
                throw erro("Orçamento de origem inválido para este vendedor.");
        }
        if (dto.getItens() == null || dto.getItens().size() > 100 ||
                (dto.getItens().isEmpty() && !"rascunho".equals(status)))
            throw erro("Adicione de 1 a 100 itens.");

        Map<Integer, Produto> bloqueados = new HashMap<>();
        if (paga) {
            SortedSet<Integer> ids = new TreeSet<>();
            for (ItemVendaRequestDto item : dto.getItens())
                if (!"servico".equals(item.getTipo())) ids.add(inteiro(item.getProdutoId(), "produto"));
            for (Integer id : ids) bloqueados.put(id, produtos.findByIdForUpdate(id).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado: " + id)));
        }

        Venda venda = anterior == null ? new Venda() : anterior;
        if (anterior != null) venda.getItens().clear();
        venda.setCodigo(codigo);
        venda.setStatus(status);
        venda.setDataVenda(dto.getData() == null ? LocalDateTime.now() : dto.getData());
        venda.setUsuario(usuario);
        venda.setVendedorNome(usuario.getNome());
        venda.setClienteNome(texto(dto.getCliente(), 80));
        venda.setClienteTelefone(texto(dto.getClienteTelefone(), 20));
        venda.setVeiculoModelo(texto(dto.getVeiculoModelo(), 80));
        venda.setVeiculoTipo(texto(dto.getVeiculoTipo(), 40));
        venda.setVeiculoAno(texto(dto.getVeiculoAno(), 4));
        venda.setVeiculoCor(texto(dto.getVeiculoCor(), 30));
        venda.setVeiculoPlaca(texto(dto.getVeiculoPlaca(), 8));
        venda.setFormaPagamento(texto(dto.getPagamento(), 30));
        venda.setParcelas(dto.getParcelas() == null ? 1 : dto.getParcelas());
        if (venda.getParcelas() < 1 || venda.getParcelas() > 12) throw erro("Número de parcelas inválido.");
        venda.setPagamentoConfirmado(paga);
        venda.setValorParcela(opcional(dto.getValorParcela()));
        venda.setTotalCobrado(opcional(dto.getTotalCobrado()));
        venda.setPagamentoComJuros(dto.getPagamentoComJuros());
        venda.setObservacao(texto(dto.getObservacao(), 300));
        if (paga) {
            venda.setDataPagamento(LocalDateTime.now());
            venda.setUsuarioPagamento(usuario);
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (ItemVendaRequestDto entrada : dto.getItens()) {
            if (entrada.getQuantidade() == null || entrada.getQuantidade() < 1 || entrada.getQuantidade() > 999)
                throw erro("Quantidade inválida.");
            BigDecimal preco = dinheiro(entrada.getPreco(), "Preço unitário");
            boolean servico = "servico".equals(entrada.getTipo());
            if (!servico && entrada.getTipo() != null && !"produto".equals(entrada.getTipo()))
                throw erro("Tipo de item inválido.");
            Produto produto = null;
            if (!servico) {
                int id = inteiro(entrada.getProdutoId(), "produto");
                produto = paga ? bloqueados.get(id) : produtos.findById(id).orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado: " + id));
                if (!Boolean.TRUE.equals(produto.getAtivo())) throw erro("Produto inativo: " + produto.getNome());
                if (paga) {
                    if (preco.compareTo(dinheiro(produto.getPrecoVenda(), "Preço do produto")) != 0)
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "O preço de " + produto.getNome() + " mudou. Atualize o carrinho.");
                }
            }
            String nome = servico ? texto(entrada.getNome(), 100) : produto.getNome();
            if (nome == null || nome.isBlank()) throw erro("Nome do serviço obrigatório.");
            ItemVenda item = new ItemVenda();
            item.setTipo(servico ? "servico" : "produto");
            item.setProduto(produto);
            item.setNomeSnapshot(nome);
            item.setCategoriaSnapshot(servico ? texto(entrada.getCategoria(), 100) : produto.getCategoria());
            item.setDetalhe(texto(entrada.getDetalhe(), 120));
            item.setTipoVeiculo(texto(entrada.getTipoVeiculo(), 40));
            item.setAreaAplicacao(texto(entrada.getArea(), 100));
            item.setConfiguracaoValor(texto(entrada.getConfiguracaoValor(), 30));
            item.setQuantidade(entrada.getQuantidade());
            item.setPrecoUnitario(preco.doubleValue());
            item.setDesconto(0.0);
            BigDecimal totalItem = preco.multiply(BigDecimal.valueOf(entrada.getQuantidade())).setScale(2, RoundingMode.HALF_UP);
            item.setSubtotal(totalItem.doubleValue());
            venda.adicionarItem(item);
            subtotal = subtotal.add(totalItem);
        }
        BigDecimal desconto = dinheiro(dto.getDesconto() == null ? 0.0 : dto.getDesconto(), "Desconto");
        if (desconto.compareTo(subtotal) > 0) throw erro("Desconto maior que o subtotal.");
        BigDecimal total = subtotal.subtract(desconto).setScale(2, RoundingMode.HALF_UP);
        venda.setDesconto(desconto.doubleValue());
        venda.setValorTotal(total.doubleValue());
        if (paga || "aguardando_pagamento".equals(status)) validarPagamento(venda);
        Venda salva = vendas.saveAndFlush(venda);
        if (paga) efetivarPagamento(salva, usuario, bloqueados);
        if (origemOrcamento != null) vendas.delete(origemOrcamento);
        return new VendaResponseDto(salva);
    }

    private Usuario validarUsuario(String usuarioId) {
        Integer id = inteiro(usuarioId, "vendedor");
        Usuario usuario = usuarios.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendedor não encontrado."));
        if (!List.of("ADMIN", "GERENTE", "FUNCIONARIO").contains(usuario.getPerfil()))
            throw erro("Usuário sem perfil de venda.");
        return usuario;
    }

    private void efetivarPagamento(Venda venda, Usuario responsavel, Map<Integer, Produto> bloqueados) {
        SortedMap<Integer, Integer> quantidades = new TreeMap<>();
        for (ItemVenda item : venda.getItens()) {
            if (item.getProduto() != null)
                quantidades.merge(item.getProduto().getIdProduto(), item.getQuantidade(), Integer::sum);
        }
        for (var entrada : quantidades.entrySet()) {
            Produto produto = bloqueados.computeIfAbsent(entrada.getKey(), id ->
                    produtos.findByIdForUpdate(id).orElseThrow(() ->
                            new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado: " + id)));
            if (!Boolean.TRUE.equals(produto.getAtivo()))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Produto inativo: " + produto.getNome());
            if (produto.getQuantidadeEstoque() < entrada.getValue())
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Estoque insuficiente para " + produto.getNome());
            produto.setQuantidadeEstoque(produto.getQuantidadeEstoque() - entrada.getValue());
        }
        if (financeiro.existsByVendaAndTipoIgnoreCase(venda, "RECEITA"))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta venda já possui uma receita.");
        for (ItemVenda item : venda.getItens()) {
            if (item.getProduto() != null)
                saidas.save(new SaidaEstoque(venda, item, bloqueados.get(item.getProduto().getIdProduto()),
                        responsavel, venda.getDataPagamento(), item.getQuantidade()));
        }
        financeiro.save(new MovimentacaoFinanceira(venda, "RECEITA", venda.getDataPagamento(),
                "Venda V-" + String.format("%04d", venda.getIdVenda()), venda.getFormaPagamento(),
                venda.getValorTotal(), "Vendas"));
    }

    private void validarPagamento(Venda venda) {
        String forma = venda.getFormaPagamento();
        int parcelas = venda.getParcelas() == null ? 1 : venda.getParcelas();
        boolean credito = forma != null && forma.startsWith("CREDITO ");
        if (credito) {
            if (!forma.equals("CREDITO " + parcelas + "X") || parcelas < 1 || parcelas > 12)
                throw erro("Condições do crédito inválidas.");
        } else if (forma == null || !List.of("PIX", "DEBITO", "DINHEIRO").contains(forma) || parcelas != 1) {
            throw erro("Forma de pagamento ou parcelas inválidas.");
        }
        BigDecimal total = dinheiro(venda.getValorTotal(), "Total");
        boolean juros = credito && parcelas > 6;
        BigDecimal parcela;
        BigDecimal totalCobrado;
        if (juros) {
            BigDecimal taxa = new BigDecimal("0.0199");
            BigDecimal fator = BigDecimal.ONE.add(taxa).pow(parcelas, java.math.MathContext.DECIMAL64);
            parcela = total.multiply(taxa).multiply(fator)
                    .divide(fator.subtract(BigDecimal.ONE), 10, RoundingMode.HALF_UP)
                    .setScale(2, RoundingMode.HALF_UP);
            totalCobrado = parcela.multiply(BigDecimal.valueOf(parcelas)).setScale(2, RoundingMode.HALF_UP);
        } else {
            parcela = total.divide(BigDecimal.valueOf(parcelas), 2, RoundingMode.HALF_UP);
            totalCobrado = total;
        }
        if (venda.getValorParcela() != null &&
                dinheiro(venda.getValorParcela(), "Parcela").compareTo(parcela) != 0)
            throw erro("Valor da parcela diverge do cálculo.");
        if (venda.getTotalCobrado() != null &&
                dinheiro(venda.getTotalCobrado(), "Total cobrado").compareTo(totalCobrado) != 0)
            throw erro("Total cobrado diverge do cálculo.");
        if (venda.getPagamentoComJuros() != null && venda.getPagamentoComJuros() != juros)
            throw erro("Indicação de juros incompatível com as parcelas.");
        venda.setPagamentoComJuros(juros);
        venda.setValorParcela(parcela.doubleValue());
        venda.setTotalCobrado(totalCobrado.doubleValue());
    }

    private Integer inteiro(String valor, String campo) {
        try { return Integer.valueOf(valor); }
        catch (Exception e) { throw erro("Identificador do " + campo + " inválido."); }
    }
    private BigDecimal dinheiro(Double valor, String campo) {
        if (valor == null || !Double.isFinite(valor) || valor < 0) throw erro(campo + " inválido.");
        BigDecimal numero = BigDecimal.valueOf(valor);
        if (numero.scale() > 2 || numero.compareTo(new BigDecimal("99999999.99")) > 0)
            throw erro(campo + " deve ter no máximo duas casas decimais.");
        return numero.setScale(2, RoundingMode.HALF_UP);
    }
    private Double opcional(Double valor) { return valor == null ? null : dinheiro(valor, "Valor do pagamento").doubleValue(); }
    private String texto(String valor, int limite) {
        if (valor == null) return null;
        String semEspaco = valor.trim();
        if (semEspaco.length() > limite) throw erro("Campo de texto excede " + limite + " caracteres.");
        return semEspaco;
    }
    private ResponseStatusException erro(String mensagem) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensagem); }
}
