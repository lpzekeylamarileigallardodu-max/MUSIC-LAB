package com.academia.academia.infrastructure.adapter.in.web.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginDto(
        @NotBlank(message = "El CI es obligatorio") String ci,
        @NotBlank(message = "La contraseña es obligatoria") String password) {
}
