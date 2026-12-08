package school.sptech.glic.controller;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import school.sptech.glic.dto.*;
import school.sptech.glic.service.EstoqueService;
import java.util.List;

@RestController
@RequestMapping("/estoque")
@CrossOrigin(origins = "*")
public class EstoqueController {
    private final EstoqueService estoque;
    public EstoqueController(EstoqueService estoque) { this.estoque = estoque; }

    @GetMapping("/movimentacoes")
    public ResponseEntity<List<MovimentacaoEstoqueResponseDto>> listar(
            @RequestParam(required = false) Integer produtoId,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String busca) {
        return ResponseEntity.ok(estoque.listar(produtoId, tipo, busca));
    }

    @PostMapping("/entradas")
    public ResponseEntity<MovimentacaoEstoqueResponseDto> entrada(@Valid @RequestBody EntradaEstoqueRequestDto dto) {
        return ResponseEntity.status(201).body(estoque.registrarEntrada(dto));
    }

    @PostMapping("/ajustes")
    public ResponseEntity<MovimentacaoEstoqueResponseDto> ajuste(@Valid @RequestBody AjusteEstoqueRequestDto dto) {
        return ResponseEntity.status(201).body(estoque.registrarAjuste(dto));
    }
}
