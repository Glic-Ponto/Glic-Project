package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.EntradaEstoque;
import java.util.List;
import java.util.Optional;

public interface EntradaEstoqueRepository extends JpaRepository<EntradaEstoque, Integer> {
    boolean existsByObservacao(String observacao);
    Optional<EntradaEstoque> findByChaveOperacao(String chaveOperacao);
    List<EntradaEstoque> findByProdutoIdProduto(Integer produtoId);
    List<EntradaEstoque> findAllByOrderByDataEntradaDesc();
}
