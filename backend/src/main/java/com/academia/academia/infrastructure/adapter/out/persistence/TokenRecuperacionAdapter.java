package com.academia.academia.infrastructure.adapter.out.persistence;

import com.academia.academia.domain.port.out.TokenRecuperacionPuerto;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Optional;

@Component
public class TokenRecuperacionAdapter implements TokenRecuperacionPuerto {

    private final SpringDataTokenRecuperacionRepository tokens;
    private final SpringDataUsuarioRepository usuarios;
    private final SpringDataBitacoraRepository bitacora;

    public TokenRecuperacionAdapter(SpringDataTokenRecuperacionRepository tokens,
                                    SpringDataUsuarioRepository usuarios,
                                    SpringDataBitacoraRepository bitacora) {
        this.tokens = tokens;
        this.usuarios = usuarios;
        this.bitacora = bitacora;
    }

    @Override
    public void anularPendientes(Integer idUsuario) {
        tokens.anularPendientes(idUsuario, LocalDateTime.now());
    }

    @Override
    public void guardar(Integer idUsuario, String hash, LocalDateTime expira) {
        TokenRecuperacionJpaEntity t = new TokenRecuperacionJpaEntity();
        t.setIdUsuario(idUsuario);
        t.setTokenHash(hash);
        t.setFechaCreacion(LocalDateTime.now());
        t.setFechaExpiracion(expira);
        t.setUsado(false);
        tokens.save(t);
    }

    @Override
    public Optional<Token> buscarPorHash(String hash) {
        return tokens.findByTokenHash(hash)
                .map(t -> new Token(t.getId(), t.getIdUsuario(), t.getFechaExpiracion(), Boolean.TRUE.equals(t.getUsado())));
    }

    @Override
    public void marcarUsado(Integer idToken) {
        tokens.findById(idToken).ifPresent(t -> {
            t.setUsado(true);
            t.setFechaUso(LocalDateTime.now());
        });
    }

    @Override
    public void cambiarPassword(Integer idUsuario, String hash) {
        usuarios.findById(idUsuario).ifPresent(u -> u.setContrasena(hash));
    }

    @Override
    public void bitacora(Integer idUsuario, String accion, String descripcion, String ip) {
        Apoyo.bitacora(bitacora, idUsuario, accion, "usuario", String.valueOf(idUsuario), descripcion, ip);
    }
}
