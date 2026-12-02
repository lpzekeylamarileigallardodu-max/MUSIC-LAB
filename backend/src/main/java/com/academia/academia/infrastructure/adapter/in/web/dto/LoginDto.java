package com.academia.academia.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginDto(
        @NotBlank(message = "Escribe tu correo o tu CI") String usuario,
        @NotBlank(message = "La contraseña es obligatoria") String password) {
}
