package school.sptech.glic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import school.sptech.glic.entity.Venda;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface VendaRepository extends JpaRepository<Venda, Integer> {
    boolean existsByObservacao(String observacao);

    List<Venda> findByDataVendaBetween(LocalDateTime inicio, LocalDateTime fim);

    List<Venda> findAllByOrderByDataVendaDesc();
    Optional<Venda> findByCodigo(String codigo);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Venda v where v.idVenda = :id")
    Optional<Venda> findByIdForUpdate(@Param("id") Integer id);
    @Query("select v from Venda v where (v.status = 'finalizada' and v.dataPagamento between :inicio and :fim) or ((v.status is null or (v.status = 'finalizada' and v.dataPagamento is null)) and v.dataVenda between :inicio and :fim)")
    List<Venda> findPagasNoPeriodo(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);
}
