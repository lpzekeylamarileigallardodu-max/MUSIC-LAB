package com.academia.academia.domain.port.in;

public interface CuentaCasosDeUso {

    int MINUTOS_VALIDEZ = 30;

    String solicitarRecuperacion(String usuario, String ip);

    void restablecer(String token, String passwordNueva, String ip);

    void cambiarPassword(String correo, String passwordActual, String passwordNueva, String ip);
}
