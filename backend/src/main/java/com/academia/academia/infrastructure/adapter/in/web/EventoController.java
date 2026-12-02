package com.academia.academia.infrastructure.adapter.in.web;

import com.academia.academia.domain.model.Evento;
import com.academia.academia.domain.port.in.EventosCasosDeUso;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
public class EventoController {

    public record EventoDto(String nombre, String descripcion, String tipo, LocalDateTime inicio, LocalDateTime fin,
                            Integer idAula, String lugarExterno) {
    }

    public record EstadoEventoDto(String estado) {
    }

    private final EventosCasosDeUso eventos;

    public EventoController(EventosCasosDeUso eventos) {
        this.eventos = eventos;
    }

    @GetMapping("/api/eventos")
    public List<Evento.Publico> proximos() {
        return eventos.proximos();
    }

    @GetMapping("/api/admin/eventos")
    public Evento.Listado listado() {
        return eventos.listado();
    }

    @PostMapping("/api/admin/eventos")
    public Evento.Admin crear(@RequestBody EventoDto dto, Authentication auth, HttpServletRequest req) {
        return eventos.crear(new Evento.Datos(dto.nombre(), dto.descripcion(), dto.tipo(), dto.inicio(), dto.fin(),
                dto.idAula(), dto.lugarExterno()), auth.getName(), req.getRemoteAddr());
    }

    @PatchMapping("/api/admin/eventos/{id}/estado")
    public Evento.Admin estado(@PathVariable Integer id, @RequestBody EstadoEventoDto dto, Authentication auth,
                               HttpServletRequest req) {
        return eventos.cambiarEstado(id, dto.estado(), auth.getName(), req.getRemoteAddr());
    }
}
