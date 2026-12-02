package com.academia.academia.application.service;

import com.academia.academia.domain.exception.RecursoNoEncontradoException;
import com.academia.academia.domain.exception.ReglaDeNegocioException;
import com.academia.academia.domain.model.Evento;
import com.academia.academia.domain.model.TipoUsuario;
import com.academia.academia.domain.model.Usuario;
import com.academia.academia.domain.port.in.EventosCasosDeUso;
import com.academia.academia.domain.port.out.EventosPuerto;
import com.academia.academia.domain.port.out.UsuarioRepositorioPuerto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class EventosServiceImpl implements EventosCasosDeUso {

    private static final Set<String> ESTADOS_DIRECTOR = Set.of("APROBADO", "REALIZADO", "CANCELADO");

    private final EventosPuerto eventos;
    private final UsuarioRepositorioPuerto usuarios;

    public EventosServiceImpl(EventosPuerto eventos, UsuarioRepositorioPuerto usuarios) {
        this.eventos = eventos;
        this.usuarios = usuarios;
    }

    @Override
    public List<Evento.Publico> proximos() {
        return eventos.aprobadosDesde(LocalDateTime.now());
    }

    @Override
    public Evento.Listado listado() {
        return new Evento.Listado(eventos.todos(), eventos.aulas());
    }

    @Override
    @Transactional
    public Evento.Admin crear(Evento.Datos d, String correoActor, String ip) {
        Usuario director = director(correoActor);
        String nombre = d.nombre() == null ? "" : d.nombre().trim();
        if (nombre.length() < 3 || nombre.length() > 150) {
            throw new ReglaDeNegocioException("El nombre del evento debe tener entre 3 y 150 caracteres");
        }
        if (d.tipo() == null || !Evento.TIPOS.contains(d.tipo())) {
            throw new ReglaDeNegocioException("Elige el tipo de evento");
        }
        if (d.inicio() == null) {
            throw new ReglaDeNegocioException("Elige la fecha y hora del evento");
        }
        if (d.inicio().isBefore(LocalDateTime.now())) {
            throw new ReglaDeNegocioException("La fecha del evento no puede estar en el pasado");
        }
        if (d.fin() != null && !d.fin().isAfter(d.inicio())) {
            throw new ReglaDeNegocioException("La hora de fin debe ser después de la hora de inicio");
        }
        String lugar = d.lugarExterno() == null || d.lugarExterno().isBlank() ? null : d.lugarExterno().trim();
        if (d.idAula() == null && lugar == null) {
            throw new ReglaDeNegocioException("Elige un aula o escribe el lugar del evento");
        }
        if (d.idAula() != null && !eventos.existeAula(d.idAula())) {
            throw new RecursoNoEncontradoException("El aula elegida no existe");
        }
        String descripcion = d.descripcion() == null || d.descripcion().isBlank() ? null : d.descripcion().trim();
        Evento.Admin creado = eventos.crearAprobado(
                new Evento.Datos(nombre, descripcion, d.tipo(), d.inicio(), d.fin(), d.idAula(), d.idAula() == null ? lugar : null),
                director.getId());
        eventos.bitacora(director.getId(), "CREAR", creado.id(), "Creó y aprobó el evento " + nombre, ip);
        return creado;
    }

    @Override
    @Transactional
    public Evento.Admin cambiarEstado(Integer id, String estado, String correoActor, String ip) {
        Usuario director = director(correoActor);
        if (estado == null || !ESTADOS_DIRECTOR.contains(estado)) {
            throw new ReglaDeNegocioException("Estado no válido");
        }
        Evento.Admin actual = eventos.buscar(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("El evento no existe"));
        if ("CANCELADO".equals(actual.estado()) || "REALIZADO".equals(actual.estado())) {
            throw new ReglaDeNegocioException("Este evento ya está " + actual.estado().toLowerCase());
        }
        Evento.Admin cambiado = eventos.cambiarEstado(id, estado, director.getId());
        String accion = "CANCELADO".equals(estado) ? "ANULAR" : "ACTUALIZAR";
        eventos.bitacora(director.getId(), accion, id, "Evento " + actual.nombre() + ": " + estado.toLowerCase(), ip);
        return cambiado;
    }

    private Usuario director(String correo) {
        Usuario u = usuarios.buscarPorCorreo(correo)
                .orElseThrow(() -> new ReglaDeNegocioException("Sesión no válida"));
        if (u.getTipoUsuario() != TipoUsuario.DIRECTOR) {
            throw new ReglaDeNegocioException("Solo el director puede crear o cambiar eventos");
        }
        return u;
    }
}
