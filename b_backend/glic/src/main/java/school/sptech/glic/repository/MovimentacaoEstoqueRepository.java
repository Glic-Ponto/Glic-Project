package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.MovimentacaoEstoque;

import java.util.List;

public interface MovimentacaoEstoqueRepository extends JpaRepository<MovimentacaoEstoque, Integer> {
    List<MovimentacaoEstoque> findByProdutoIdProdutoOrderByDataMovimentacaoDescIdMovimentacaoEstoqueDesc(Integer idProduto);
}
