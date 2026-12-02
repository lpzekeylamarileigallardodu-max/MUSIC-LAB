import type { Sesion } from "../api";
import { IconEngranaje, IconLuna, IconSol, IconUsuario, IconNota } from "./Icons";
import { ConLeyenda } from "./Leyenda";
import Notificaciones from "./Notificaciones";

type Props = {
  theme: "light" | "dark";
  sesion: Sesion | null;

  modoPanel?: boolean;
  onToggleTheme: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onAjustes?: () => void;
};

export default function Navbar({ theme, sesion, onToggleTheme, onLogin, onLogout, onAjustes }: Props) {
  return (
    <header className="navbar">
      <div className="logo">
        <span className="logo-icon">
          <IconNota size={28} />
        </span>
        <div>
          <strong>Jaime Gallardo</strong>
          <small>ACADEMIA DE MÚSICA</small>
        </div>
      </div>

      <div className="nav-actions">
        <ConLeyenda texto={theme === "light" ? "Modo oscuro" : "Modo claro"}>
          <button className="theme-btn" onClick={onToggleTheme} aria-label="Cambiar tema">
            {theme === "light" ? <IconLuna size={20} /> : <IconSol size={20} />}
          </button>
        </ConLeyenda>

        {sesion ? (
          <>
            <ConLeyenda texto="Configuración">
              <button className="square-btn" aria-label="Configuración" onClick={onAjustes}>
                <IconEngranaje size={20} />
              </button>
            </ConLeyenda>
            <Notificaciones sesion={sesion} />
            <span className="user-name">{sesion.nombre}</span>
            <ConLeyenda texto="Salir de tu cuenta">
              <button className="btn-ghost" onClick={onLogout}>
                Cerrar sesión
              </button>
            </ConLeyenda>
          </>
        ) : (
          <ConLeyenda texto="Entra con tu correo y contraseña">
            <button className="btn-primary" onClick={onLogin}>
              <IconUsuario size={16} /> Iniciar Sesión
            </button>
          </ConLeyenda>
        )}
      </div>
    </header>
  );
}
