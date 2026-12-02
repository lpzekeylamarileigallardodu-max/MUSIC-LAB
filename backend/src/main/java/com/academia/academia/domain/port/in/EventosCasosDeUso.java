package com.academia.academia.domain.port.in;

import com.academia.academia.domain.model.Evento;

import java.util.List;

public interface EventosCasosDeUso {

    List<Evento.Publico> proximos();

    Evento.Listado listado();

    Evento.Admin crear(Evento.Datos datos, String correoActor, String ip);

    Evento.Admin cambiarEstado(Integer id, String estado, String correoActor, String ip);
}
