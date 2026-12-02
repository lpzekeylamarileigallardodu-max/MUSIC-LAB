package com.academia.academia.application.service;

import com.academia.academia.domain.exception.ReglaDeNegocioException;
import com.academia.academia.domain.model.Usuario;
import com.academia.academia.domain.port.in.CuentaCasosDeUso;
import com.academia.academia.domain.port.out.NotificadorCorreoPuerto;
import com.academia.academia.domain.port.out.PasswordHasherPuerto;
import com.academia.academia.domain.port.out.TokenRecuperacionPuerto;
import com.academia.academia.domain.port.out.UsuarioRepositorioPuerto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class CuentaServiceImpl implements CuentaCasosDeUso {

    private static final SecureRandom AZAR = new SecureRandom();

    private final UsuarioRepositorioPuerto usuarios;
    private final TokenRecuperacionPuerto tokens;
    private final PasswordHasherPuerto hasher;
    private final NotificadorCorreoPuerto correo;
    private final String urlWeb;

    public CuentaServiceImpl(UsuarioRepositorioPuerto usuarios,
                             TokenRecuperacionPuerto tokens,
                             PasswordHasherPuerto hasher,
                             NotificadorCorreoPuerto correo,
                             @Value("${academia.web.url:http://localhost:5173}") String urlWeb) {
        this.usuarios = usuarios;
        this.tokens = tokens;
        this.hasher = hasher;
        this.correo = correo;
        this.urlWeb = urlWeb;
    }

    @Override
    @Transactional
    public String solicitarRecuperacion(String usuarioIngresado, String ip) {
        String respuesta = "Si la cuenta existe, te enviamos un correo con un enlace para crear una contraseña nueva. Vence en "
                + MINUTOS_VALIDEZ + " minutos.";
        if (usuarioIngresado == null || usuarioIngresado.isBlank()) {
            throw new ReglaDeNegocioException("Escribe tu correo o tu CI");
        }
        Optional<Usuario> encontrado = AutenticacionServiceImpl.buscarPorCorreoOCi(usuarios, usuarioIngresado);
        if (encontrado.isEmpty() || !Boolean.TRUE.equals(encontrado.get().getActivo())) {
            return respuesta;
        }
        Usuario u = encontrado.get();

        byte[] bytes = new byte[32];
        AZAR.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        tokens.anularPendientes(u.getId());
        tokens.guardar(u.getId(), sha256(token), LocalDateTime.now().plusMinutes(MINUTOS_VALIDEZ));
        tokens.bitacora(u.getId(), "CREAR", "Pidió recuperar su contraseña", ip);

        String enlace = urlWeb.replaceAll("/+$", "") + "/?token=" + token;
        boolean enviado = correo.enviarRecuperacion(u.getNombreCompleto(), u.getCorreo(), enlace, MINUTOS_VALIDEZ);
        if (!enviado) {
            throw new ReglaDeNegocioException("No se pudo enviar el correo de recuperación. Avisa a la academia.");
        }
        return "Te enviamos un correo a " + ocultar(u.getCorreo()) + " con un enlace para crear una contraseña nueva. Vence en "
                + MINUTOS_VALIDEZ + " minutos.";
    }

    @Override
    @Transactional
    public void restablecer(String token, String passwordNueva, String ip) {
        validarPassword(passwordNueva);
        if (token == null || token.isBlank()) {
            throw new ReglaDeNegocioException("El enlace no es válido");
        }
        TokenRecuperacionPuerto.Token t = tokens.buscarPorHash(sha256(token.trim()))
                .orElseThrow(() -> new ReglaDeNegocioException("El enlace no es válido. Pide uno nuevo."));
        if (t.usado()) {
            throw new ReglaDeNegocioException("Este enlace ya se usó. Pide uno nuevo.");
        }
        if (t.expira().isBefore(LocalDateTime.now())) {
            throw new ReglaDeNegocioException("El enlace venció. Pide uno nuevo.");
        }
        tokens.cambiarPassword(t.idUsuario(), hasher.encriptar(passwordNueva));
        tokens.marcarUsado(t.id());
        tokens.bitacora(t.idUsuario(), "ACTUALIZAR", "Restableció su contraseña con el enlace del correo", ip);
    }

    @Override
    @Transactional
    public void cambiarPassword(String correoActor, String passwordActual, String passwordNueva, String ip) {
        Usuario u = usuarios.buscarPorCorreo(correoActor)
                .orElseThrow(() -> new ReglaDeNegocioException("No se encontró tu cuenta"));
        if (passwordActual == null || !hasher.coincide(passwordActual, u.getPasswordHash())) {
            throw new ReglaDeNegocioException("La contraseña actual no es correcta");
        }
        validarPassword(passwordNueva);
        if (hasher.coincide(passwordNueva, u.getPasswordHash())) {
            throw new ReglaDeNegocioException("La contraseña nueva debe ser distinta a la actual");
        }
        tokens.cambiarPassword(u.getId(), hasher.encriptar(passwordNueva));
        tokens.bitacora(u.getId(), "ACTUALIZAR", "Cambió su contraseña desde Ajustes", ip);
    }

    private static void validarPassword(String p) {
        if (p == null || p.length() < 8 || p.length() > 64) {
            throw new ReglaDeNegocioException("La contraseña debe tener entre 8 y 64 caracteres");
        }
        if (!p.matches(".*[A-Za-z].*") || !p.matches(".*\\d.*")) {
            throw new ReglaDeNegocioException("La contraseña debe tener al menos una letra y un número");
        }
    }

    static String sha256(String texto) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    static String ocultar(String correo) {
        int arroba = correo.indexOf('@');
        if (arroba <= 1) return correo;
        String nombre = correo.substring(0, arroba);
        int visibles = Math.min(2, nombre.length() - 1);
        return nombre.substring(0, visibles) + "*".repeat(Math.max(3, nombre.length() - visibles)) + correo.substring(arroba);
    }
}
