import { useState, type FormEvent } from "react";
import { iniciarSesion, pedirRecuperacion, registrarse, restablecerPassword, type Sesion } from "../api";
import CampoPassword from "./CampoPassword";
import { IconCerrar, IconNota } from "./Icons";

export type AuthTab = "login" | "register" | "recuperar" | "restablecer";

type Props = {
  open: boolean;
  tab: AuthTab;
  motivo?: string;
  token?: string | null;
  onTabChange: (tab: AuthTab) => void;
  onClose: () => void;
  onLoginSuccess: (sesion: Sesion) => void;
};

function campo(form: FormData, nombre: string): string | undefined {
  const valor = String(form.get(nombre) ?? "").trim();
  return valor === "" ? undefined : valor;
}

export default function AuthModal({ open, tab, motivo, token, onTabChange, onClose, onLoginSuccess }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  if (!open) return null;

  const cambiarTab = (t: AuthTab) => {
    setError(null);
    setAviso(null);
    onTabChange(t);
  };

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setAviso(null);
    setEnviando(true);

    try {
      if (tab === "login") {
        const sesion = await iniciarSesion(campo(form, "usuario") ?? "", String(form.get("password") ?? ""));
        onLoginSuccess(sesion);
        return;
      }

      if (tab === "recuperar") {
        setAviso(await pedirRecuperacion(campo(form, "usuario") ?? ""));
        return;
      }

      if (tab === "restablecer") {
        const nueva = String(form.get("password") ?? "");
        if (nueva !== String(form.get("password2") ?? "")) {
          setError("Las contraseñas no coinciden");
          return;
        }
        const mensaje = await restablecerPassword(token ?? "", nueva);
        onTabChange("login");
        setAviso(mensaje);
        return;
      }

      const password = String(form.get("password") ?? "");
      if (password !== String(form.get("password2") ?? "")) {
        setError("Las contraseñas no coinciden");
        return;
      }

      const sesion = await registrarse({
        nombres: campo(form, "nombres") ?? "",
        apPat: campo(form, "apPat") ?? "",
        apMat: campo(form, "apMat"),
        ci: campo(form, "ci") ?? "",
        telefono: campo(form, "telefono"),
        direccion: campo(form, "direccion"),
        correo: campo(form, "correo") ?? "",
        password,
      });
      onLoginSuccess(sesion);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <IconNota size={22} /> Academia Jaime Gallardo
          </h2>
          <p>Tu espacio para aprender música</p>
          <button className="close-btn" onClick={onClose} aria-label="Cerrar" data-leyenda="Cerrar">
            <IconCerrar size={16} />
          </button>
        </div>

        {(tab === "login" || tab === "register") && (
        <div className="modal-tabs">
          <button className={tab === "login" ? "active" : ""} onClick={() => cambiarTab("login")}>
            Iniciar Sesión
          </button>
          <button className={tab === "register" ? "active" : ""} onClick={() => cambiarTab("register")}>
            Crear Cuenta
          </button>
        </div>
        )}

        <form className="modal-body" key={tab} onSubmit={enviar}>
          {motivo && tab !== "restablecer" && <p className="notice info">{motivo}</p>}

          {tab === "recuperar" && (
            <>
              <h3 className="auth-titulo">Recuperar contraseña</h3>
              <p className="auth-ayuda">
                Escribe tu correo o tu CI. Te mandaremos un correo con un enlace para crear una contraseña nueva. El enlace sirve una sola vez
                y vence en 30 minutos.
              </p>
              <label>
                CORREO O CI
                <input name="usuario" placeholder="correo@ejemplo.com" maxLength={150} autoComplete="off" required />
              </label>
              <button className="btn-primary big full" type="submit" disabled={enviando}>
                {enviando ? "Enviando..." : "Enviar enlace"}
              </button>
              <button type="button" className="link-btn" onClick={() => cambiarTab("login")}>
                Volver a iniciar sesión
              </button>
            </>
          )}

          {tab === "restablecer" && (
            <>
              <h3 className="auth-titulo">Crear contraseña nueva</h3>
              <p className="auth-ayuda">Mínimo 8 caracteres, con al menos una letra y un número.</p>
              <label>
                CONTRASEÑA NUEVA
                <CampoPassword name="password" minLength={8} maxLength={64} />
              </label>
              <label>
                REPETIR CONTRASEÑA
                <CampoPassword name="password2" minLength={8} maxLength={64} />
              </label>
              <button className="btn-primary big full" type="submit" disabled={enviando || !token}>
                {enviando ? "Guardando..." : "Guardar contraseña"}
              </button>
            </>
          )}

          {tab === "login" && (
            <>
              <label>
                CORREO O CI
                <input name="usuario" placeholder="correo@ejemplo.com" maxLength={150} autoComplete="username" required />
              </label>
              <label>
                CONTRASEÑA
                <CampoPassword name="password" placeholder="••••••••" />
              </label>
              <button type="button" className="link-btn derecha" onClick={() => cambiarTab("recuperar")}>
                ¿Olvidaste tu contraseña?
              </button>
              <button className="btn-primary big full" type="submit" disabled={enviando}>
                {enviando ? "Ingresando..." : "Ingresar"}
              </button>
            </>
          )}

          {tab === "register" && (
            <>
              <div className="grid-2">
                <label>
                  NOMBRES
                  <input name="nombres" autoComplete="off" placeholder="Juan" maxLength={60} required />
                </label>
                <label>
                  APELLIDO PATERNO
                  <input name="apPat" autoComplete="off" placeholder="Pérez" maxLength={40} required />
                </label>
                <label>
                  APELLIDO MATERNO
                  <input name="apMat" autoComplete="off" placeholder="López" maxLength={40} />
                </label>
                <label>
                  CI
                  <input name="ci" autoComplete="off" placeholder="12345678" maxLength={20} required />
                </label>
                <label>
                  TELÉFONO
                  <input name="telefono" autoComplete="off" placeholder="+591 700 00000" maxLength={30} />
                </label>
                <label>
                  DIRECCIÓN
                  <input name="direccion" autoComplete="off" placeholder="Zona, calle, nro." maxLength={200} />
                </label>
              </div>
              <label>
                CORREO
                <input
                  name="correo"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  maxLength={150}
                  autoComplete="off"
                  required
                />
              </label>
              <div className="grid-2">
                <label>
                  CONTRASEÑA
                  <CampoPassword name="password" minLength={8} maxLength={64} />
                </label>
                <label>
                  REPETIR CONTRASEÑA
                  <CampoPassword name="password2" minLength={8} maxLength={64} />
                </label>
              </div>
              <button className="btn-primary big full" type="submit" disabled={enviando}>
                {enviando ? "Creando cuenta..." : "Crear cuenta"}
              </button>
            </>
          )}

          {aviso && <p className="notice ok">{aviso}</p>}
          {error && <p className="notice error">{error}</p>}
        </form>
      </div>
    </div>
  );
}
