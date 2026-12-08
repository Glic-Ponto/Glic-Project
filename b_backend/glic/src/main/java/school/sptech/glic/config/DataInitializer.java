package school.sptech.glic.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import school.sptech.glic.entity.Cliente;
import school.sptech.glic.entity.Despesa;
import school.sptech.glic.entity.EntradaEstoque;
import school.sptech.glic.entity.ItemVenda;
import school.sptech.glic.entity.MovimentacaoEstoque;
import school.sptech.glic.entity.MovimentacaoFinanceira;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.entity.Usuario;
import school.sptech.glic.entity.Veiculo;
import school.sptech.glic.entity.Venda;
import school.sptech.glic.repository.ClienteRepository;
import school.sptech.glic.repository.DespesaRepository;
import school.sptech.glic.repository.EntradaEstoqueRepository;
import school.sptech.glic.repository.MovimentacaoEstoqueRepository;
import school.sptech.glic.repository.MovimentacaoFinanceiraRepository;
import school.sptech.glic.repository.ProdutoRepository;
import school.sptech.glic.repository.UsuarioRepository;
import school.sptech.glic.repository.VeiculoRepository;
import school.sptech.glic.repository.VendaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class DataInitializer implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final ProdutoRepository produtoRepository;
    private final EntradaEstoqueRepository entradaEstoqueRepository;
    private final VendaRepository vendaRepository;
    private final MovimentacaoFinanceiraRepository movimentacaoRepository;
    private final DespesaRepository despesaRepository;
    private final MovimentacaoEstoqueRepository movimentacaoEstoqueRepository;
    private final ClienteRepository clienteRepository;
    private final VeiculoRepository veiculoRepository;

    public DataInitializer(
            UsuarioRepository usuarioRepository,
            ProdutoRepository produtoRepository,
            EntradaEstoqueRepository entradaEstoqueRepository,
            VendaRepository vendaRepository,
            MovimentacaoFinanceiraRepository movimentacaoRepository,
            DespesaRepository despesaRepository,
            MovimentacaoEstoqueRepository movimentacaoEstoqueRepository,
            ClienteRepository clienteRepository,
            VeiculoRepository veiculoRepository
    ) {
        this.usuarioRepository = usuarioRepository;
        this.produtoRepository = produtoRepository;
        this.entradaEstoqueRepository = entradaEstoqueRepository;
        this.vendaRepository = vendaRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.despesaRepository = despesaRepository;
        this.movimentacaoEstoqueRepository = movimentacaoEstoqueRepository;
        this.clienteRepository = clienteRepository;
        this.veiculoRepository = veiculoRepository;
    }

    @Override
    public void run(String... args) {
        if (usuarioRepository.count() > 0 || vendaRepository.count() > 0) {
            return;
        }

        LocalDate hoje = LocalDate.now();
        LocalDateTime agora = LocalDateTime.now();

        // 1. Popular tabela USUARIO
        Usuario gestor = new Usuario("Cláudio Gestor", "gestor@glic.local", "Glic123!", "GERENTE", true, agora.minusDays(30));
        Usuario funcionario = new Usuario("Vânia Funcionária", "funcionario@glic.local", "Glic123!", "FUNCIONARIO", true, agora.minusDays(25));
        Usuario admin = new Usuario("Administrador GLIC", "admin@glic.local", "Glic123!", "ADMIN", true, agora.minusDays(60));
        usuarioRepository.saveAll(List.of(gestor, funcionario, admin));

        // 2. Popular tabela PRODUTO
        Produto pelicula = new Produto("Película automotiva", "Instalação de insulfilm", "Películas", "Glic", "3M Auto Film", 180.0, 12, 3, "un.", null, true);
        Produto multimidia = new Produto("Central multimídia", "Instalação de multimídia", "Multimídia", "Universal", "Pioneer Distribuidora", 890.0, 5, 2, "un.", null, true);
        Produto cameraRe = new Produto("Câmera de ré", "Instalação de acessórios", "Acessórios", "Universal", "TechCar Acessórios", 220.0, 4, 3, "un.", null, true);
        Produto sensor = new Produto("Sensor de estacionamento", "Instalação de acessórios", "Acessórios", "Universal", null, 160.0, 6, 2, "un.", null, true);
        produtoRepository.saveAll(List.of(pelicula, multimidia, cameraRe, sensor));

        // 3. Popular tabela ENTRADA_ESTOQUE
        EntradaEstoque entrada1 = new EntradaEstoque(pelicula, hoje.atTime(8, 30), 10, 95.0, "3M Auto Film", "Reposição de bobinas G20");
        EntradaEstoque entrada2 = new EntradaEstoque(multimidia, hoje.minusDays(3).atTime(10, 0), 5, 520.0, "Pioneer Distribuidora", "Centrais multimídia 9 pol");
        EntradaEstoque entrada3 = new EntradaEstoque(cameraRe, hoje.minusDays(7).atTime(14, 0), 6, 110.0, "TechCar Acessórios", "Câmeras de ré HD");
        entradaEstoqueRepository.saveAll(List.of(entrada1, entrada2, entrada3));
        for (EntradaEstoque entrada : List.of(entrada1, entrada2, entrada3)) {
            movimentacaoEstoqueRepository.save(new MovimentacaoEstoque(entrada.getProduto(), null, MovimentacaoEstoque.ENTRADA,
                    entrada.getQuantidade(), entrada.getDataEntrada(), entrada.getObservacao()));
        }

        // 4. Popular tabelas VENDA, ITEM_VENDA e MOVIMENTACAO_FINANCEIRA (RECEITA)
        registrarVendaInicial(funcionario, hoje.atTime(9, 30), 10.0, "PIX", "Aplicação película + câmera", List.of(
                criarItem(pelicula, 2, 180.0),
                criarItem(cameraRe, 1, 220.0)
        ));

        registrarVendaInicial(gestor, hoje.atTime(14, 15), 40.0, "CREDITO", "Kit multimídia completo", List.of(
                criarItem(multimidia, 1, 890.0),
                criarItem(sensor, 1, 160.0)
        ));

        registrarVendaInicial(funcionario, hoje.minusDays(2).atTime(11, 0), 20.0, "DINHEIRO", "Película completa", List.of(
                criarItem(pelicula, 3, 180.0)
        ));

        registrarVendaInicial(funcionario, hoje.minusDays(5).atTime(16, 20), 50.0, "CREDITO", "Instalação multimídia e câmera", List.of(
                criarItem(multimidia, 2, 890.0),
                criarItem(cameraRe, 2, 220.0)
        ));

        registrarVendaInicial(gestor, hoje.minusDays(15).atTime(10, 45), 0.0, "PIX", "Película e sensor", List.of(
                criarItem(pelicula, 2, 180.0),
                criarItem(sensor, 2, 160.0)
        ));

        // Venda com serviço aguardando pagamento e um orçamento em aberto, com cliente e veículo.
        Cliente cliente = clienteRepository.save(new Cliente("Marcos Oliveira", "(11) 98888-1234"));
        Veiculo veiculo = new Veiculo();
        veiculo.setCliente(cliente);
        veiculo.setModelo("Onix");
        veiculo.setTipo("Hatch");
        veiculo.setPlaca("FHK2B34");
        veiculo.setAno("2021");
        veiculo.setCor("Prata");
        veiculo = veiculoRepository.save(veiculo);

        Venda pendente = registrarVendaInicial(funcionario, agora.minusMinutes(20), 0.0, "PIX", "Cliente paga na retirada", List.of(
                criarItem(pelicula, 1, 180.0),
                criarServico("Aplicação de película", "Vidros laterais e traseiro", "Hatch", 150.0)
        ), cliente, veiculo, false);

        Venda orcamento = new Venda();
        orcamento.setUsuario(gestor);
        orcamento.setCliente(cliente);
        orcamento.setVeiculo(veiculo);
        orcamento.setStatus(Venda.STATUS_ORCAMENTO);
        orcamento.setDataVenda(hoje.minusDays(1).atTime(15, 0));
        orcamento.setObservacao("Cliente vai confirmar a cor da película");
        orcamento.adicionarItem(criarItem(multimidia, 1, 890.0));
        orcamento.adicionarItem(criarServico("Instalação de central multimídia", "Painel", "Hatch", 200.0));
        orcamento.setSubtotal(1090.0);
        orcamento.setDesconto(0.0);
        orcamento.setValorTotal(1090.0);
        vendaRepository.save(orcamento);

        // 5. Popular tabelas MOVIMENTACAO_FINANCEIRA (DESPESA) e DESPESA
        registrarDespesaInicial("Compra de bobinas de película", "Fornecedores", "3M Auto Film", 320.0, "PIX", "PAGA", hoje.atTime(8, 30));
        registrarDespesaInicial("Reposição de centrais multimídia", "Fornecedores", "Pioneer Distribuidora", 1200.0, "TRANSFERENCIA", "PAGA", hoje.minusDays(3).atTime(10, 0));
        registrarDespesaInicial("Conta de energia elétrica da oficina", "Infraestrutura", "Enel SP", 450.0, "PIX", "PAGA", hoje.minusDays(12).atTime(9, 0));
    }

    private ItemVenda criarItem(Produto produto, int quantidade, double precoUnitario) {
        ItemVenda item = new ItemVenda();
        item.setTipo(ItemVenda.TIPO_PRODUTO);
        item.setProduto(produto);
        item.setDescricao(produto.getNome());
        item.setQuantidade(quantidade);
        item.setPrecoUnitario(precoUnitario);
        item.setDesconto(0.0);
        item.setSubtotal(precoUnitario * quantidade);
        return item;
    }

    private ItemVenda criarServico(String descricao, String area, String tipoVeiculo, double preco) {
        ItemVenda item = new ItemVenda();
        item.setTipo(ItemVenda.TIPO_SERVICO);
        item.setDescricao(descricao);
        item.setArea(area);
        item.setTipoVeiculo(tipoVeiculo);
        item.setQuantidade(1);
        item.setPrecoUnitario(preco);
        item.setDesconto(0.0);
        item.setSubtotal(preco);
        return item;
    }

    private void registrarVendaInicial(
            Usuario usuario,
            LocalDateTime dataVenda,
            double desconto,
            String formaPagamento,
            String observacao,
            List<ItemVenda> itens
    ) {
        registrarVendaInicial(usuario, dataVenda, desconto, formaPagamento, observacao, itens, null, null, true);
    }

    private Venda registrarVendaInicial(
            Usuario usuario,
            LocalDateTime dataVenda,
            double desconto,
            String formaPagamento,
            String observacao,
            List<ItemVenda> itens,
            Cliente cliente,
            Veiculo veiculo,
            boolean pago
    ) {
        double subtotal = 0.0;
        Venda venda = new Venda();
        venda.setUsuario(usuario);
        venda.setDataVenda(dataVenda);
        venda.setDesconto(desconto);
        venda.setFormaPagamento(formaPagamento);
        venda.setObservacao(observacao);
        venda.setCliente(cliente);
        venda.setVeiculo(veiculo);
        venda.setStatus(Venda.STATUS_FINALIZADA);
        venda.setStatusPagamento(pago ? Venda.PAGAMENTO_PAGO : Venda.PAGAMENTO_AGUARDANDO);
        venda.setDataPagamento(pago ? dataVenda : null);
        venda.setParcelas(1);

        for (ItemVenda item : itens) {
            subtotal += item.getSubtotal();
            venda.adicionarItem(item);
        }

        venda.setSubtotal(subtotal);
        venda.setValorTotal(subtotal - desconto);
        venda.setTotalCobrado(subtotal - desconto);
        venda.setValorParcela(subtotal - desconto);
        Venda vendaSalva = vendaRepository.save(venda);

        String codigo = String.format("#%04d", vendaSalva.getIdVenda());
        for (ItemVenda item : vendaSalva.getItens()) {
            if (item.getProduto() != null) {
                movimentacaoEstoqueRepository.save(new MovimentacaoEstoque(item.getProduto(), vendaSalva,
                        MovimentacaoEstoque.SAIDA_VENDA, -item.getQuantidade(), dataVenda, "Venda " + codigo));
            }
        }
        if (!pago) {
            return vendaSalva;
        }
        MovimentacaoFinanceira receita = new MovimentacaoFinanceira(
                vendaSalva,
                "RECEITA",
                dataVenda,
                "Venda " + codigo + " - " + observacao,
                formaPagamento,
                vendaSalva.getValorTotal(),
                "Vendas"
        );
        movimentacaoRepository.save(receita);
        return vendaSalva;
    }

    private void registrarDespesaInicial(
            String descricao,
            String categoria,
            String fornecedor,
            double valor,
            String formaPagamento,
            String status,
            LocalDateTime data
    ) {
        MovimentacaoFinanceira mov = new MovimentacaoFinanceira(
                null,
                "DESPESA",
                data,
                descricao,
                formaPagamento,
                valor,
                categoria
        );
        MovimentacaoFinanceira movSalva = movimentacaoRepository.save(mov);

        Despesa despesa = new Despesa(
                movSalva,
                categoria,
                fornecedor,
                data.toLocalDate(),
                valor,
                status,
                descricao
        );
        despesaRepository.save(despesa);
    }
}
