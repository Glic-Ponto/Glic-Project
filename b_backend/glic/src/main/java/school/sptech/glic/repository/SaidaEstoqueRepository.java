package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.SaidaEstoque;
import java.util.List;

public interface SaidaEstoqueRepository extends JpaRepository<SaidaEstoque, Integer> {
    List<SaidaEstoque> findByProdutoIdProduto(Integer produtoId);
    List<SaidaEstoque> findAllByOrderByDataDesc();
}
