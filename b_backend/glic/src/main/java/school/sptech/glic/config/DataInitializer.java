package school.sptech.glic.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import school.sptech.glic.entity.Despesa;
import school.sptech.glic.entity.EntradaEstoque;
import school.sptech.glic.entity.ItemVenda;
import school.sptech.glic.entity.MovimentacaoFinanceira;
import school.sptech.glic.entity.Produto;
import school.sptech.glic.entity.Usuario;
import school.sptech.glic.entity.Venda;
import school.sptech.glic.entity.Servico;
import school.sptech.glic.repository.DespesaRepository;
import school.sptech.glic.repository.EntradaEstoqueRepository;
import school.sptech.glic.repository.MovimentacaoFinanceiraRepository;
import school.sptech.glic.repository.ProdutoRepository;
import school.sptech.glic.repository.UsuarioRepository;
import school.sptech.glic.repository.VendaRepository;
import school.sptech.glic.repository.ServicoRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Configuration
@Profile("demo")
public class DataInitializer implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final ProdutoRepository produtoRepository;
    private final EntradaEstoqueRepository entradaEstoqueRepository;
    private final VendaRepository vendaRepository;
    private final MovimentacaoFinanceiraRepository movimentacaoRepository;
    private final DespesaRepository despesaRepository;
    private final ServicoRepository servicoRepository;

    public DataInitializer(
            UsuarioRepository usuarioRepository,
            ProdutoRepository produtoRepository,
            EntradaEstoqueRepository entradaEstoqueRepository,
            VendaRepository vendaRepository,
            MovimentacaoFinanceiraRepository movimentacaoRepository,
            DespesaRepository despesaRepository,
            ServicoRepository servicoRepository
    ) {
        this.usuarioRepository = usuarioRepository;
        this.produtoRepository = produtoRepository;
        this.entradaEstoqueRepository = entradaEstoqueRepository;
        this.vendaRepository = vendaRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.despesaRepository = despesaRepository;
        this.servicoRepository = servicoRepository;
    }

    @Override
    public void run(String... args) {
        if (servicoRepository.count() == 0) servicoRepository.saveAll(List.of(
                new Servico("Instalação de insulfilm", "Insulfilm", 120.0, "Películas e proteção"),
                new Servico("Instalação de central multimídia", "Multimídia", 150.0, "Áudio e conectividade"),
                new Servico("Instalação de câmera de ré", "Acessórios", 90.0, "Conforto e segurança"),
                new Servico("Instalação de sensor de estacionamento", "Acessórios", 100.0, "Conforto e segurança"),
                new Servico("Instalação de som automotivo", "Multimídia", 180.0, "Áudio automotivo"),
                new Servico("Remoção de película antiga", "Insulfilm", 80.0, "Preparação dos vidros")));
        if (usuarioRepository.count() > 0 || vendaRepository.count() > 0) return;

        LocalDate hoje = LocalDate.now();
        LocalDateTime agora = LocalDateTime.now();

        // 1. Popular tabela USUARIO
        Usuario gestor = new Usuario("Cláudio Gestor", "gestor@glic.local", "Glic123!", "GERENTE", true, agora.minusDays(30));
        Usuario funcionario = new Usuario("Vânia Funcionária", "funcionario@glic.local", "Glic123!", "FUNCIONARIO", true, agora.minusDays(25));
        Usuario admin = new Usuario("Administrador GLIC", "admin@glic.local", "Glic123!", "ADMIN", true, agora.minusDays(60));
        usuarioRepository.saveAll(List.of(gestor, funcionario, admin));

        // 2. Popular tabela PRODUTO
        Produto pelicula = new Produto("Pel\u00edcula automotiva", "PEL-001", "Insulfilm", "Glic", "3M Auto Film", 180.0, 9, 3, "un.", null, true);
        Produto multimidia = new Produto("Central multim\u00eddia", "MUL-002", "Multim\u00eddia", "Universal", "Pioneer Distribuidora", 890.0, 3, 2, "un.", null, true);
        Produto cameraRe = new Produto("C\u00e2mera de r\u00e9", "CAM-003", "Acess\u00f3rios", "Universal", "TechCar Acess\u00f3rios", 220.0, 1, 3, "un.", null, true);
        Produto sensor = new Produto("Sensor de estacionamento", "SEN-004", "Seguran\u00e7a automotiva", "Universal", null, 160.0, 9, 2, "un.", null, true);
        produtoRepository.saveAll(List.of(pelicula, multimidia, cameraRe, sensor,
                new Produto("Alto-falante automotivo", "SOM-005", "Som automotivo", "Glic", "Som Distribuidora", 250.0, 8, 2, "un.", null, true),
                new Produto("M\u00f3dulo amplificador", "MOD-006", "Som automotivo", "Glic", "Som Distribuidora", 450.0, 3, 2, "un.", null, true),
                new Produto("Kit de ilumina\u00e7\u00e3o LED", "LED-007", "Ilumina\u00e7\u00e3o", "Universal", "Auto Luz", 120.0, 10, 2, "un.", null, true),
                new Produto("Pel\u00edcula antivandalismo", "PEL-008", "Insulfilm", "Glic", "3M Auto Film", 350.0, 7, 2, "un.", null, true),
                new Produto("Central multim\u00eddia premium", "MUL-009", "Multim\u00eddia", "Pioneer", "Pioneer Distribuidora", 1490.0, 2, 1, "un.", null, true),
                new Produto("Cabo RCA automotivo", "CAB-010", "Som automotivo", "Universal", "Som Distribuidora", 45.0, 20, 4, "un.", null, true),
                new Produto("Antena automotiva", "ANT-011", "Acess\u00f3rios", "Universal", "Auto Acess\u00f3rios", 85.0, 0, 2, "un.", null, true),
                new Produto("Kit de instala\u00e7\u00e3o multim\u00eddia", "KIT-012", "Multim\u00eddia", "Universal", "Pioneer Distribuidora", 95.0, 1, 2, "un.", null, true)));

        // 3. Popular tabela ENTRADA_ESTOQUE
        EntradaEstoque entrada1 = new EntradaEstoque(pelicula, hoje.atTime(8, 30), 10, 95.0, "3M Auto Film", "Reposição de bobinas G20");
        EntradaEstoque entrada2 = new EntradaEstoque(multimidia, hoje.minusDays(3).atTime(10, 0), 5, 520.0, "Pioneer Distribuidora", "Centrais multimídia 9 pol");
        EntradaEstoque entrada3 = new EntradaEstoque(cameraRe, hoje.minusDays(7).atTime(14, 0), 6, 110.0, "TechCar Acessórios", "Câmeras de ré HD");
        pelicula.setQuantidadeEstoque(pelicula.getQuantidadeEstoque() + entrada1.getQuantidade());
        multimidia.setQuantidadeEstoque(multimidia.getQuantidadeEstoque() + entrada2.getQuantidade());
        cameraRe.setQuantidadeEstoque(cameraRe.getQuantidadeEstoque() + entrada3.getQuantidade());
        produtoRepository.saveAll(List.of(pelicula, multimidia, cameraRe));
        entradaEstoqueRepository.saveAll(List.of(entrada1, entrada2, entrada3));

        // 4. Popular tabelas VENDA, ITEM_VENDA e MOVIMENTACAO_FINANCEIRA (RECEITA)
        registrarVendaInicial(funcionario, hoje.atTime(9, 30), 10.0, "PIX", "Aplicação película + câmera", List.of(
                criarItem(pelicula, 2, 180.0),
                criarItem(cameraRe, 1, 220.0)
        ));

        registrarVendaInicial(gestor, hoje.atTime(14, 15), 40.0, "CARTAO", "Kit multimídia completo", List.of(
                criarItem(multimidia, 1, 890.0),
                criarItem(sensor, 1, 160.0)
        ));

        registrarVendaInicial(funcionario, hoje.minusDays(2).atTime(11, 0), 20.0, "DINHEIRO", "Película completa", List.of(
                criarItem(pelicula, 3, 180.0)
        ));

        registrarVendaInicial(funcionario, hoje.minusDays(5).atTime(16, 20), 50.0, "CARTAO", "Instalação multimídia e câmera", List.of(
                criarItem(multimidia, 2, 890.0),
                criarItem(cameraRe, 2, 220.0)
        ));

        registrarVendaInicial(gestor, hoje.minusDays(15).atTime(10, 45), 0.0, "PIX", "Película e sensor", List.of(
                criarItem(pelicula, 2, 180.0),
                criarItem(sensor, 2, 160.0)
        ));

        Servico instalacaoInsulfilm = servicoRepository.findAll().stream()
                .filter(servico -> servico.getNome().equals("Instalação de insulfilm"))
                .findFirst().orElseThrow();
        registrarOrcamentoInicial(funcionario, hoje.minusDays(1).atTime(15, 0), pelicula, instalacaoInsulfilm);

        // 5. Popular tabelas MOVIMENTACAO_FINANCEIRA (DESPESA) e DESPESA
        registrarDespesaInicial("Compra de bobinas de película", "Fornecedores", "3M Auto Film", 320.0, "PIX", "PAGA", hoje.atTime(8, 30));
        registrarDespesaInicial("Reposição de centrais multimídia", "Fornecedores", "Pioneer Distribuidora", 1200.0, "TRANSFERENCIA", "PAGA", hoje.minusDays(3).atTime(10, 0));
        registrarDespesaInicial("Conta de energia elétrica da oficina", "Infraestrutura", "Enel SP", 450.0, "PIX", "PAGA", hoje.minusDays(12).atTime(9, 0));
    }

    private ItemVenda criarItem(Produto produto, int quantidade, double precoUnitario) {
        ItemVenda item = new ItemVenda();
        item.setProduto(produto);
        item.setQuantidade(quantidade);
        item.setPrecoUnitario(precoUnitario);
        item.setDesconto(0.0);
        item.setSubtotal(precoUnitario * quantidade);
        return item;
    }

    private void registrarOrcamentoInicial(Usuario usuario, LocalDateTime data, Produto produto, Servico servico) {
        Venda orcamento = new Venda();
        orcamento.setUsuario(usuario);
        orcamento.setDataVenda(data);
        orcamento.setDesconto(20.0);
        orcamento.setValorTotal(produto.getPrecoVenda() + servico.getPreco() - 20.0);
        orcamento.setFormaPagamento(null);
        orcamento.setStatus("ORCAMENTO");
        orcamento.setClienteNome("Mariana Costa");
        orcamento.setVeiculo("Chevrolet Onix");
        orcamento.setPlacaVeiculo("DEF2G34");
        orcamento.setTipoVeiculo("Hatch / Sedan");
        orcamento.setAreaAplicacao("Vidros laterais + traseiro");
        orcamento.setObservacao("Orçamento aguardando aprovação");

        ItemVenda itemProduto = criarItem(produto, 1, produto.getPrecoVenda());
        itemProduto.setNomeItem(produto.getNome());
        itemProduto.setCategoriaItem(produto.getCategoria());
        itemProduto.setTipoVeiculo("Hatch / Sedan");
        itemProduto.setAreaAplicacao("Vidros laterais + traseiro");
        orcamento.adicionarItem(itemProduto);

        ItemVenda itemServico = new ItemVenda();
        itemServico.setServico(servico);
        itemServico.setNomeItem(servico.getNome());
        itemServico.setCategoriaItem(servico.getCategoria());
        itemServico.setTipoVeiculo("Hatch / Sedan");
        itemServico.setAreaAplicacao("Vidros laterais + traseiro");
        itemServico.setQuantidade(1);
        itemServico.setPrecoUnitario(servico.getPreco());
        itemServico.setDesconto(0.0);
        itemServico.setSubtotal(servico.getPreco());
        orcamento.adicionarItem(itemServico);
        vendaRepository.save(orcamento);
    }

    private void registrarVendaInicial(
            Usuario usuario,
            LocalDateTime dataVenda,
            double desconto,
            String formaPagamento,
            String observacao,
            List<ItemVenda> itens
    ) {
        double subtotal = 0.0;
        Venda venda = new Venda();
        venda.setUsuario(usuario);
        venda.setDataVenda(dataVenda);
        venda.setDesconto(desconto);
        venda.setFormaPagamento(formaPagamento);
        venda.setObservacao(observacao);

        for (ItemVenda item : itens) {
            subtotal += item.getSubtotal();
            if (item.getProduto() != null) {
                Produto produto = item.getProduto();
                produto.setQuantidadeEstoque(produto.getQuantidadeEstoque() - item.getQuantidade());
                produtoRepository.save(produto);
            }
            venda.adicionarItem(item);
        }

        venda.setValorTotal(subtotal - desconto);
        Venda vendaSalva = vendaRepository.save(venda);

        String codigo = String.format("V-%04d", vendaSalva.getIdVenda());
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
