package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.AjusteEstoque;
import java.util.List;
import java.util.Optional;

public interface AjusteEstoqueRepository extends JpaRepository<AjusteEstoque, Integer> {
    Optional<AjusteEstoque> findByChaveOperacao(String chaveOperacao);
    List<AjusteEstoque> findByProdutoIdProduto(Integer produtoId);
    List<AjusteEstoque> findAllByOrderByDataDesc();
}
