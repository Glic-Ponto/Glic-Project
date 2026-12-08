package school.sptech.glic.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice(assignableTypes = { ProdutoController.class, EstoqueController.class })
public class ProdutoExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> tratarValidacao(MethodArgumentNotValidException exception) {
        var erros = exception.getBindingResult().getFieldErrors().stream()
                .map(erro -> Map.of(
                        "field", erro.getField(),
                        "defaultMessage", erro.getDefaultMessage() == null ? "Valor inválido" : erro.getDefaultMessage()
                ))
                .toList();
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("message", "Verifique os campos do produto.");
        corpo.put("errors", erros);
        return ResponseEntity.badRequest().body(corpo);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> tratarStatus(ResponseStatusException exception) {
        String mensagem = exception.getReason() == null ? "A operação falhou." : exception.getReason();
        return ResponseEntity.status(exception.getStatusCode()).body(Map.of("message", mensagem));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> tratarCorpoInvalido() {
        return ResponseEntity.badRequest().body(Map.of("message", "O corpo da requisição é inválido."));
    }
}
