package com.academia.academia.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface SpringDataTokenRecuperacionRepository extends JpaRepository<TokenRecuperacionJpaEntity, Integer> {

    Optional<TokenRecuperacionJpaEntity> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
            update TokenRecuperacionJpaEntity t set t.usado = true, t.fechaUso = :ahora
            where t.idUsuario = :idUsuario and t.usado = false""")
    int anularPendientes(@Param("idUsuario") Integer idUsuario, @Param("ahora") LocalDateTime ahora);
}
