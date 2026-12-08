package school.sptech.glic.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import school.sptech.glic.dto.VendaRequestDto;
import school.sptech.glic.dto.VendaResponseDto;
import school.sptech.glic.service.VendaService;

import java.util.List;

@RestController
@RequestMapping("/vendas")
@CrossOrigin(origins = "*")
@Tag(name = "Vendas", description = "Registro e consulta de vendas e orçamentos")
public class VendaController {

    private final VendaService vendaService;

    public VendaController(VendaService vendaService) {
        this.vendaService = vendaService;
    }

    @GetMapping
    @Operation(summary = "Listar vendas e orçamentos", description = "Retorna vendas e orçamentos do mais recente para o mais antigo. Filtre com status=FINALIZADA ou status=ORCAMENTO.")
    @ApiResponse(responseCode = "200", description = "Lista retornada (pode ser vazia)")
    public ResponseEntity<List<VendaResponseDto>> listar(
            @Parameter(description = "FINALIZADA ou ORCAMENTO", example = "FINALIZADA")
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(vendaService.listar(status));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar venda ou orçamento pelo id")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Venda encontrada"),
            @ApiResponse(responseCode = "404", description = "Venda não encontrada")
    })
    public ResponseEntity<VendaResponseDto> buscar(@PathVariable Integer id) {
        return ResponseEntity.ok(vendaService.buscar(id));
    }

    @PostMapping
    @Operation(summary = "Registrar venda", description = "Registra a venda com cliente, veículo, produtos e serviços. Baixa o estoque dos produtos e, se o pagamento foi confirmado, gera a receita. Com orcamentoId, transforma o orçamento em venda.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Venda registrada"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "404", description = "Usuário, produto ou orçamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "Estoque insuficiente, preço alterado ou orçamento já finalizado")
    })
    public ResponseEntity<VendaResponseDto> registrarVenda(@Valid @RequestBody VendaRequestDto dto) {
        return ResponseEntity.status(201).body(vendaService.registrarVenda(dto));
    }

    @PatchMapping("/{id}/pagamento")
    @Operation(summary = "Registrar pagamento", description = "Confirma o recebimento de uma venda que estava aguardando pagamento e gera a receita.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagamento registrado"),
            @ApiResponse(responseCode = "404", description = "Venda não encontrada"),
            @ApiResponse(responseCode = "409", description = "Pagamento já registrado ou venda é um orçamento")
    })
    public ResponseEntity<VendaResponseDto> registrarPagamento(@PathVariable Integer id) {
        return ResponseEntity.ok(vendaService.registrarPagamento(id));
    }

    @PostMapping("/orcamentos")
    @Operation(summary = "Salvar orçamento", description = "Cria um orçamento. Não baixa estoque nem gera receita.")
    @ApiResponse(responseCode = "201", description = "Orçamento criado")
    public ResponseEntity<VendaResponseDto> criarOrcamento(@Valid @RequestBody VendaRequestDto dto) {
        return ResponseEntity.status(201).body(vendaService.salvarOrcamento(null, dto));
    }

    @PutMapping("/orcamentos/{id}")
    @Operation(summary = "Atualizar orçamento")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Orçamento atualizado"),
            @ApiResponse(responseCode = "404", description = "Orçamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "O registro não é mais um orçamento")
    })
    public ResponseEntity<VendaResponseDto> atualizarOrcamento(@PathVariable Integer id, @Valid @RequestBody VendaRequestDto dto) {
        return ResponseEntity.ok(vendaService.salvarOrcamento(id, dto));
    }

    @DeleteMapping("/orcamentos/{id}")
    @Operation(summary = "Excluir orçamento")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Orçamento excluído"),
            @ApiResponse(responseCode = "404", description = "Orçamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "O registro não é um orçamento")
    })
    public ResponseEntity<Void> excluirOrcamento(@PathVariable Integer id) {
        vendaService.excluirOrcamento(id);
        return ResponseEntity.noContent().build();
    }
}
