package school.sptech.glic.controller;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import school.sptech.glic.dto.ServicoResponseDto;
import school.sptech.glic.repository.ServicoRepository;
import java.util.List;

@RestController
@RequestMapping("/servicos")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"}, allowCredentials = "true")
public class ServicoController {
    private final ServicoRepository servicoRepository;
    public ServicoController(ServicoRepository servicoRepository) { this.servicoRepository = servicoRepository; }
    @GetMapping public List<ServicoResponseDto> listar() { return servicoRepository.findAllByAtivoTrueOrderByCategoriaAscNomeAsc().stream().map(ServicoResponseDto::new).toList(); }
}
