import { useState, type FormEvent } from "react";
import { cambiarPassword, NoAutenticadoError, type Sesion } from "../api";
import CampoPassword from "./CampoPassword";
import { IconCerrar, IconEngranaje, IconLlave, IconLuna, IconSol, IconTexto, IconUsuario } from "./Icons";
import { TIPO_LEGIBLE } from "./admin/util";

export type TamanoLetra = "normal" | "grande" | "muy-grande";

export const ZOOM: Record<TamanoLetra, number> = { normal: 1, grande: 1.1, "muy-grande": 1.15 };

type Props = {
  sesion: Sesion;
  theme: "light" | "dark";
  tamano: TamanoLetra;
  onTheme: (t: "light" | "dark") => void;
  onTamano: (t: TamanoLetra) => void;
  onCerrar: () => void;
  onExpira: () => void;
};

export default function Ajustes({ sesion, theme, tamano, onTheme, onTamano, onCerrar, onExpira }: Props) {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    const nueva = String(datos.get("nueva") ?? "");
    if (nueva !== String(datos.get("nueva2") ?? "")) {
      setAviso({ tipo: "error", texto: "Las contraseñas nuevas no coinciden" });
      return;
    }
    setEnviando(true);
    setAviso(null);
    try {
      const texto = await cambiarPassword(String(datos.get("actual") ?? ""), nueva);
      setAviso({ tipo: "ok", texto });
      formulario.reset();
    } catch (err) {
      if (err instanceof NoAutenticadoError) onExpira();
      else setAviso({ tipo: "error", texto: err instanceof Error ? err.message : "No se pudo cambiar la contraseña" });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="overlay" onClick={onCerrar}>
      <div className="modal ajustes" role="dialog" aria-label="Configuración" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <IconEngranaje size={22} /> Configuración
          </h2>
          <p>Ajusta la plataforma a tu gusto</p>
          <button className="close-btn" onClick={onCerrar} aria-label="Cerrar" data-leyenda="Cerrar">
            <IconCerrar size={16} />
          </button>
        </div>

        <div className="modal-body">
          <section className="ajustes-bloque">
            <h3>
              <IconUsuario size={18} /> Mi cuenta
            </h3>
            <div className="ajustes-cuenta">
              <span className="curso-avatar">
                {sesion.nombre
                  .split(" ")
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")}
              </span>
              <div>
                <strong>{sesion.nombre}</strong>
                <small>{TIPO_LEGIBLE[sesion.tipoUsuario]} · entras con tu correo o tu CI</small>
              </div>
            </div>
          </section>

          <section className="ajustes-bloque">
            <h3>{theme === "light" ? <IconSol size={18} /> : <IconLuna size={18} />} Apariencia</h3>
            <div className="ajustes-opciones">
              <button className={theme === "light" ? "activo" : ""} onClick={() => onTheme("light")}>
                <IconSol size={16} /> Claro
              </button>
              <button className={theme === "dark" ? "activo" : ""} onClick={() => onTheme("dark")}>
                <IconLuna size={16} /> Oscuro
              </button>
            </div>
          </section>

          <section className="ajustes-bloque">
            <h3>
              <IconTexto size={18} /> Tamaño de letra
            </h3>
            <div className="ajustes-opciones">
              {(["normal", "grande", "muy-grande"] as TamanoLetra[]).map((t) => (
                <button key={t} className={tamano === t ? "activo" : ""} onClick={() => onTamano(t)}>
                  <span style={{ fontSize: 12 * ZOOM[t] }}>Aa</span> {t === "normal" ? "Normal" : t === "grande" ? "Grande" : "Muy grande"}
                </button>
              ))}
            </div>
          </section>

          <section className="ajustes-bloque">
            <h3>
              <IconLlave size={18} /> Cambiar contraseña
            </h3>
            <form className="ajustes-form" onSubmit={guardar}>
              <label>
                CONTRASEÑA ACTUAL
                <CampoPassword name="actual" />
              </label>
              <div className="grid-2">
                <label>
                  NUEVA
                  <CampoPassword name="nueva" minLength={8} maxLength={64} />
                </label>
                <label>
                  REPETIR NUEVA
                  <CampoPassword name="nueva2" minLength={8} maxLength={64} />
                </label>
              </div>
              <button className="btn-primary full" type="submit" disabled={enviando}>
                {enviando ? "Guardando..." : "Guardar contraseña"}
              </button>
              {aviso && <p className={`notice ${aviso.tipo}`}>{aviso.texto}</p>}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
