package com.academia.academia.application.service;

import com.academia.academia.domain.model.LoginResultado;
import com.academia.academia.domain.model.Usuario;
import com.academia.academia.domain.port.in.AutenticacionCasosDeUso;
import com.academia.academia.domain.port.out.PasswordHasherPuerto;
import com.academia.academia.domain.port.out.UsuarioRepositorioPuerto;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AutenticacionServiceImpl implements AutenticacionCasosDeUso {

    private static final String CREDENCIALES_INVALIDAS = "Correo, CI o contraseña incorrectos";
    private static final String USUARIO_INACTIVO = "Usuario inactivo. Comunícate con la academia.";

    private final UsuarioRepositorioPuerto usuarioRepositorio;
    private final PasswordHasherPuerto passwordHasher;

    public AutenticacionServiceImpl(UsuarioRepositorioPuerto usuarioRepositorio,
                                    PasswordHasherPuerto passwordHasher) {
        this.usuarioRepositorio = usuarioRepositorio;
        this.passwordHasher = passwordHasher;
    }

    @Override
    public LoginResultado login(String usuarioIngresado, String password) {
        if (usuarioIngresado == null || password == null) {
            return LoginResultado.fallido(CREDENCIALES_INVALIDAS);
        }

        Optional<Usuario> usuarioOpt = buscarPorCorreoOCi(usuarioRepositorio, usuarioIngresado);
        if (usuarioOpt.isEmpty()
                || !passwordHasher.coincide(password, usuarioOpt.get().getPasswordHash())) {
            return LoginResultado.fallido(CREDENCIALES_INVALIDAS);
        }

        Usuario usuario = usuarioOpt.get();
        if (!Boolean.TRUE.equals(usuario.getActivo())) {
            return LoginResultado.fallido(USUARIO_INACTIVO);
        }

        return LoginResultado.exitoso(usuario.getTipoUsuario(), usuario.getNombreCompleto(), usuario.getCorreo());
    }

    public static Optional<Usuario> buscarPorCorreoOCi(UsuarioRepositorioPuerto repositorio, String texto) {
        String limpio = texto.trim();
        if (limpio.contains("@")) {
            return repositorio.buscarPorCorreo(limpio.toLowerCase(java.util.Locale.ROOT));
        }
        String ci = limpio.replaceFirst("(?i)^c\\.?\\s*i\\.?\\s*", "").replace(" ", "");
        return repositorio.buscarPorCi(ci);
    }

    @Override
    public Optional<LoginResultado> sesionDe(String correo) {
        return usuarioRepositorio.buscarPorCorreo(correo.trim())
                .filter(usuario -> Boolean.TRUE.equals(usuario.getActivo()))
                .map(usuario -> LoginResultado.exitoso(usuario.getTipoUsuario(), usuario.getNombreCompleto()));
    }
}
