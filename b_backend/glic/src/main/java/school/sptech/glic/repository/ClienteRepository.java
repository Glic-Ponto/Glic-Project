package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.Cliente;

import java.util.Optional;

public interface ClienteRepository extends JpaRepository<Cliente, Integer> {
    Optional<Cliente> findFirstByTelefone(String telefone);
    Optional<Cliente> findFirstByNomeIgnoreCaseAndTelefoneIsNull(String nome);
}
