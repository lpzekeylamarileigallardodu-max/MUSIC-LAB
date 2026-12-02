package com.academia.academia.domain.model;

import java.time.LocalDateTime;
import java.util.List;

public final class Evento {

    private Evento() {
    }

    public static final List<String> TIPOS = List.of("RECITAL", "CONCIERTO", "TALLER", "AUDICION", "OTRO");

    public record Publico(Integer id, String nombre, String descripcion, String tipo, LocalDateTime inicio,
                          LocalDateTime fin, String lugar) {
    }

    public record Admin(Integer id, String nombre, String descripcion, String tipo, LocalDateTime inicio,
                        LocalDateTime fin, Integer idAula, String lugar, String estado, String creador) {
    }

    public record Aula(Integer id, String nombre) {
    }

    public record Listado(List<Admin> eventos, List<Aula> aulas) {
    }

    public record Datos(String nombre, String descripcion, String tipo, LocalDateTime inicio, LocalDateTime fin,
                        Integer idAula, String lugarExterno) {
    }
}
