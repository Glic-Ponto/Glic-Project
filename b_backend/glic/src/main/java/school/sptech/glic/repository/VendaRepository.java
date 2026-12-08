package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import school.sptech.glic.entity.Venda;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface VendaRepository extends JpaRepository<Venda, Integer> {
    List<Venda> findByDataVendaBetween(LocalDateTime inicio, LocalDateTime fim);
    List<Venda> findAllByOrderByDataVendaDesc();
    Optional<Venda> findByCodigoOperacao(String codigoOperacao);

    // Vendas finalizadas no período (registros antigos sem status contam como finalizados).
    @Query("select v from Venda v where (v.status is null or v.status = 'FINALIZADA') and v.dataVenda between :inicio and :fim")
    List<Venda> buscarFinalizadasNoPeriodo(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);
}
