package com.academia.academia.domain.port.out;

import com.academia.academia.domain.model.Evento;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface EventosPuerto {

    List<Evento.Publico> aprobadosDesde(LocalDateTime desde);

    List<Evento.Admin> todos();

    List<Evento.Aula> aulas();

    boolean existeAula(Integer idAula);

    Optional<Evento.Admin> buscar(Integer id);

    Evento.Admin crearAprobado(Evento.Datos datos, Integer idDirector);

    Evento.Admin cambiarEstado(Integer id, String estado, Integer idActor);

    void bitacora(Integer idUsuario, String accion, Integer idEvento, String descripcion, String ip);
}
