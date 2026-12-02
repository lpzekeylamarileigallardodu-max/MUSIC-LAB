package com.academia.academia.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SpringDataEventoRepository extends JpaRepository<EventoJpaEntity, Integer> {

    @Query("""
            select e, a.nombreAula, pe.estado from EventoJpaEntity e
            left join e.aula a
            left join ParticipacionEventoJpaEntity pe on pe.evento = e and pe.usuario.id = :idUsuario
            where e.estado in ('APROBADO', 'REALIZADO')
            order by e.inicio desc""")
    List<Object[]> visiblesPara(@Param("idUsuario") Integer idUsuario);

    @Query("""
            select e, a.nombreAula from EventoJpaEntity e
            left join e.aula a
            where e.estado = 'APROBADO' and e.inicio >= :desde
            order by e.inicio asc""")
    List<Object[]> aprobadosDesde(@Param("desde") LocalDateTime desde);

    @Query("""
            select e, a.nombreAula, u.nombreCompleto from EventoJpaEntity e
            left join e.aula a
            left join UsuarioJpaEntity u on u.id = e.idUsuarioCreador
            order by e.inicio desc""")
    List<Object[]> todosConDetalle();

    @Query("""
            select e, a.nombreAula, u.nombreCompleto from EventoJpaEntity e
            left join e.aula a
            left join UsuarioJpaEntity u on u.id = e.idUsuarioCreador
            where e.id = :id""")
    List<Object[]> unoConDetalle(@Param("id") Integer id);
}
