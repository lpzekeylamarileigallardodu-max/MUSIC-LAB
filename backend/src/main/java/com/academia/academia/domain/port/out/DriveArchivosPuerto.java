package com.academia.academia.domain.port.out;

public interface DriveArchivosPuerto {

    String PATRON_ENLACE = "https://drive\\.google\\.com/file/d/[A-Za-z0-9_-]+/view";

    boolean configurado();

    String subir(byte[] contenido, String nombre, String tipoMime);
}
