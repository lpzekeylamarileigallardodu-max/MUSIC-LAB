# Academia Jaime Gallardo

Sistema de gestión de una academia de música: inscripciones, cuotas y pagos, horarios, asistencia, notas, material, préstamos de instrumentos y reportes en Excel.

- **Backend:** Spring Boot 4 (Java 21), arquitectura hexagonal, JPA (sin SQL nativo), Apache POI.
- **Frontend:** React 18 + TypeScript + Vite.
- **Base de datos:** PostgreSQL 16 en Docker.

## Cómo levantarlo

1. Instalar Docker Desktop, Java 21 y Node (o doble clic en `INSTALAR_TODO.bat`, que instala lo que falte).
2. Doble clic en `INICIAR.bat`: levanta la base en Docker (`localhost:5433`), el backend (`localhost:8080`) y el frontend (`localhost:5173`).
3. Se entra con el **correo** (o el CI) y la contraseña. Usuarios de prueba en `perfiles_prueba.txt` (clave `clave123`).

Para comprobar que todo responde: doble clic en `PROBAR.bat` (resultado en `pruebas/probar.log`).

Correo (bienvenida y recuperar contraseña): variables de entorno `MAIL_USERNAME` y `MAIL_PASSWORD` (Gmail + clave de aplicación). Sin eso, el enlace de recuperación sale en la consola del backend.

Google Drive (opcional): con las variables `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET` y `GOOGLE_DRIVE_REFRESH_TOKEN`, los comprobantes y el material se suben a Drive y la base solo guarda el link. Sin ellas se guardan en la carpeta `uploads`.

## Documentación
- `CAMBIOS_OBSERVACIONES.md`: qué se hizo por cada observación del ingeniero.
- `CAMBIOS_PANEL_DOCENTE.md`: cambios del panel docente.
