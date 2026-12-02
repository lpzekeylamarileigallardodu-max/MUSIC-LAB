import { useEffect, useState } from "react";
import { proximosEventos, type EventoPublico, type TipoEvento } from "../api";
import { IconCalendario, IconLugar, IconReloj } from "./Icons";

export const TIPO_EVENTO: Record<TipoEvento, string> = {
  RECITAL: "Recital",
  CONCIERTO: "Concierto",
  TALLER: "Taller",
  AUDICION: "Audición",
  OTRO: "Evento",
};

const MES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

export function horaEvento(e: { inicio: string; fin: string | null }): string {
  const h = (iso: string) => new Date(iso).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false });
  return e.fin ? `${h(e.inicio)} – ${h(e.fin)}` : h(e.inicio);
}

export function FechaEvento({ inicio }: { inicio: string }) {
  const d = new Date(inicio);
  return (
    <div className="evento-fecha" aria-hidden="true">
      <strong>{d.getDate()}</strong>
      <span>{MES[d.getMonth()]}</span>
    </div>
  );
}

export default function EventosPublicos() {
  const [eventos, setEventos] = useState<EventoPublico[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    proximosEventos()
      .then(setEventos)
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="notice error">No se pudieron cargar los eventos. Intenta más tarde.</p>;
  if (!eventos) return <p className="muted">Cargando eventos…</p>;
  if (eventos.length === 0) return <p className="muted">Por ahora no hay eventos programados. ¡Vuelve pronto!</p>;

  return (
    <ul className="eventos-lista">
      {eventos.map((e) => (
        <li key={e.id} className="evento-item">
          <FechaEvento inicio={e.inicio} />
          <div className="evento-info">
            <span className="curso-chip">{TIPO_EVENTO[e.tipo]}</span>
            <h3>{e.nombre}</h3>
            {e.descripcion && <p>{e.descripcion}</p>}
            <div className="evento-datos">
              <span>
                <IconCalendario size={14} />
                {new Date(e.inicio).toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long" })}
              </span>
              <span>
                <IconReloj size={14} /> {horaEvento(e)}
              </span>
              <span>
                <IconLugar size={14} /> {e.lugar}
              </span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
