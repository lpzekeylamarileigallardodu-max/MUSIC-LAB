package com.academia.academia.domain.port.out;

import java.time.LocalDateTime;
import java.util.Optional;

public interface TokenRecuperacionPuerto {

    record Token(Integer id, Integer idUsuario, LocalDateTime expira, boolean usado) {
    }

    void anularPendientes(Integer idUsuario);

    void guardar(Integer idUsuario, String hash, LocalDateTime expira);

    Optional<Token> buscarPorHash(String hash);

    void marcarUsado(Integer idToken);

    void cambiarPassword(Integer idUsuario, String hash);

    void bitacora(Integer idUsuario, String accion, String descripcion, String ip);
}
