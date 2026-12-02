package com.academia.academia.infrastructure.adapter.out.persistence;

import com.academia.academia.domain.model.Evento;
import com.academia.academia.domain.port.out.EventosPuerto;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Component
public class EventosAdapter implements EventosPuerto {

    private final SpringDataEventoRepository eventos;
    private final SpringDataAulaRepository aulas;
    private final SpringDataBitacoraRepository bitacora;

    public EventosAdapter(SpringDataEventoRepository eventos, SpringDataAulaRepository aulas,
                          SpringDataBitacoraRepository bitacora) {
        this.eventos = eventos;
        this.aulas = aulas;
        this.bitacora = bitacora;
    }

    @Override
    public List<Evento.Publico> aprobadosDesde(LocalDateTime desde) {
        return eventos.aprobadosDesde(desde).stream().map(f -> {
            EventoJpaEntity e = (EventoJpaEntity) f[0];
            return new Evento.Publico(e.getId(), e.getNombre(), e.getDescripcion(), e.getTipo(), e.getInicio(),
                    e.getFin(), lugar(e, (String) f[1]));
        }).toList();
    }

    @Override
    public List<Evento.Admin> todos() {
        return eventos.todosConDetalle().stream().map(EventosAdapter::aAdmin).toList();
    }

    @Override
    public List<Evento.Aula> aulas() {
        return aulas.findAllByOrderByNombreAulaAsc().stream()
                .map(a -> new Evento.Aula(a.getId(), a.getNombreAula()))
                .toList();
    }

    @Override
    public boolean existeAula(Integer idAula) {
        return aulas.existsById(idAula);
    }

    @Override
    public Optional<Evento.Admin> buscar(Integer id) {
        return eventos.unoConDetalle(id).stream().findFirst().map(EventosAdapter::aAdmin);
    }

    @Override
    public Evento.Admin crearAprobado(Evento.Datos d, Integer idDirector) {
        EventoJpaEntity e = new EventoJpaEntity();
        e.setNombre(d.nombre());
        e.setDescripcion(d.descripcion());
        e.setTipo(d.tipo());
        e.setInicio(d.inicio());
        e.setFin(d.fin());
        e.setAula(d.idAula() == null ? null : aulas.getReferenceById(d.idAula()));
        e.setLugarExterno(d.lugarExterno());
        e.setEstado("APROBADO");
        e.setIdUsuarioCreador(idDirector);
        e.setIdUsuarioAprobador(idDirector);
        e.setFechaAprobacion(LocalDateTime.now());
        Integer id = eventos.saveAndFlush(e).getId();
        return buscar(id).orElseThrow();
    }

    @Override
    public Evento.Admin cambiarEstado(Integer id, String estado, Integer idActor) {
        EventoJpaEntity e = eventos.findById(id).orElseThrow();
        e.setEstado(estado);
        if (e.getIdUsuarioAprobador() == null && !"CANCELADO".equals(estado)) {
            e.setIdUsuarioAprobador(idActor);
            e.setFechaAprobacion(LocalDateTime.now());
        }
        eventos.saveAndFlush(e);
        return buscar(id).orElseThrow();
    }

    @Override
    public void bitacora(Integer idUsuario, String accion, Integer idEvento, String descripcion, String ip) {
        Apoyo.bitacora(bitacora, idUsuario, accion, "evento", String.valueOf(idEvento), descripcion, ip);
    }

    private static Evento.Admin aAdmin(Object[] f) {
        EventoJpaEntity e = (EventoJpaEntity) f[0];
        return new Evento.Admin(e.getId(), e.getNombre(), e.getDescripcion(), e.getTipo(), e.getInicio(), e.getFin(),
                e.getAula() == null ? null : e.getAula().getId(), lugar(e, (String) f[1]), e.getEstado(), (String) f[2]);
    }

    private static String lugar(EventoJpaEntity e, String aula) {
        if (aula != null) {
            return aula;
        }
        return e.getLugarExterno() == null ? "Por confirmar" : e.getLugarExterno();
    }
}
