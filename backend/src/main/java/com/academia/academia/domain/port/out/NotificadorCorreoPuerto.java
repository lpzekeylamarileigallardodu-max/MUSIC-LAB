package com.academia.academia.domain.port.out;

public interface NotificadorCorreoPuerto {

    void enviarBienvenida(String nombre, String correo);

    boolean enviarRecuperacion(String nombre, String correo, String enlace, int minutos);
}
