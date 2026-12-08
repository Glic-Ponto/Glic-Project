package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.Produto;

import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProdutoRepository extends JpaRepository<Produto, Integer> {

    Optional<Produto> findFirstByNomeIgnoreCase(String nome);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Produto p where p.idProduto = :id")
    Optional<Produto> findByIdForUpdate(@Param("id") Integer id);
}
