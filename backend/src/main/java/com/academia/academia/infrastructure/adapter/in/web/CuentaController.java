package com.academia.academia.infrastructure.adapter.in.web;

import com.academia.academia.domain.port.in.CuentaCasosDeUso;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class CuentaController {

    public record RecuperarDto(String usuario) {
    }

    public record RestablecerDto(String token, String password) {
    }

    public record CambiarPasswordDto(String actual, String nueva) {
    }

    private final CuentaCasosDeUso cuenta;

    public CuentaController(CuentaCasosDeUso cuenta) {
        this.cuenta = cuenta;
    }

    @PostMapping("/api/auth/recuperar")
    public Map<String, String> recuperar(@RequestBody RecuperarDto dto, HttpServletRequest request) {
        return Map.of("mensaje", cuenta.solicitarRecuperacion(dto.usuario(), request.getRemoteAddr()));
    }

    @PostMapping("/api/auth/restablecer")
    public Map<String, String> restablecer(@RequestBody RestablecerDto dto, HttpServletRequest request) {
        cuenta.restablecer(dto.token(), dto.password(), request.getRemoteAddr());
        return Map.of("mensaje", "Listo. Ya puedes entrar con tu correo y tu contraseña nueva.");
    }

    @PostMapping("/api/cuenta/password")
    public ResponseEntity<Map<String, String>> cambiarPassword(@RequestBody CambiarPasswordDto dto,
                                                               Authentication authentication,
                                                               HttpServletRequest request) {
        cuenta.cambiarPassword(authentication.getName(), dto.actual(), dto.nueva(), request.getRemoteAddr());
        return ResponseEntity.ok(Map.of("mensaje", "Contraseña actualizada."));
    }
}
