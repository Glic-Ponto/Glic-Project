package school.sptech.glic.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

// Padroniza os erros da API no formato { "status": 400, "mensagem": "..." } para o front-end exibir.
@RestControllerAdvice
public class TratadorErros {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> tratarStatus(ResponseStatusException erro) {
        String mensagem = erro.getReason() != null ? erro.getReason() : "Não foi possível concluir a operação.";
        return resposta(erro.getStatusCode().value(), mensagem);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> tratarValidacao(MethodArgumentNotValidException erro) {
        String mensagem = erro.getBindingResult().getAllErrors().stream()
                .findFirst()
                .map(e -> e.getDefaultMessage())
                .orElse("Dados inválidos.");
        return resposta(HttpStatus.BAD_REQUEST.value(), mensagem);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, Object>> tratarFormato(Exception erro) {
        return resposta(HttpStatus.BAD_REQUEST.value(), "Os dados enviados estão em um formato inválido.");
    }

    private ResponseEntity<Map<String, Object>> resposta(int status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("status", status, "mensagem", mensagem));
    }
}
