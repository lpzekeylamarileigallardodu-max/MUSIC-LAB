import { useState, type FormEvent } from "react";
import {
  adminCrearEvento,
  adminEstadoEvento,
  adminEventos,
  NoAutenticadoError,
  type EstadoEvento,
  type EventoAdmin,
  type TipoEvento,
  type TipoUsuario,
} from "../../api";
import BotonIcono from "../Leyenda";
import { IconCalendario, IconCheck, IconCerrar, IconLugar, IconMas, IconReloj } from "../Icons";
import { FechaEvento, horaEvento, TIPO_EVENTO } from "../EventosPublicos";
import Estado from "./Estado";
import { useCarga } from "./useCarga";

type Props = { onExpira: () => void; tipoUsuario: TipoUsuario };

const ESTADO_LEGIBLE: Record<EstadoEvento, string> = {
  PENDIENTE: "Pendiente",
  APROBADO: "Aprobado",
  REALIZADO: "Realizado",
  CANCELADO: "Cancelado",
};

const CLASE_ESTADO: Record<EstadoEvento, string> = {
  PENDIENTE: "pill warn",
  APROBADO: "pill ok",
  REALIZADO: "pill off",
  CANCELADO: "pill bad",
};

const VACIO = { nombre: "", descripcion: "", tipo: "CONCIERTO" as TipoEvento, fecha: "", horaInicio: "19:00", horaFin: "", aula: "", lugar: "" };

export default function EventosAdmin({ onExpira, tipoUsuario }: Props) {
  const { datos, setDatos, error, cargando, recargar } = useCarga(adminEventos, onExpira);
  const [form, setForm] = useState(VACIO);
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ clase: string; texto: string } | null>(null);
  const esDirector = tipoUsuario === "DIRECTOR";

  if (!datos) return <Estado cargando={cargando} error={error} onReintentar={recargar} />;

  const fallo = (err: unknown) => {
    if (err instanceof NoAutenticadoError) onExpira();
    else setAviso({ clase: "error", texto: err instanceof Error ? err.message : "No se pudo guardar" });
  };

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    setAviso(null);
    if (form.horaFin && form.horaFin <= form.horaInicio) {
      setAviso({ clase: "error", texto: "La hora de fin debe ser después de la hora de inicio" });
      return;
    }
    setOcupado(true);
    try {
      const nuevo = await adminCrearEvento({
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || null,
        tipo: form.tipo,
        inicio: `${form.fecha}T${form.horaInicio}:00`,
        fin: form.horaFin ? `${form.fecha}T${form.horaFin}:00` : null,
        idAula: form.aula === "" || form.aula === "otro" ? null : Number(form.aula),
        lugarExterno: form.aula === "otro" ? form.lugar.trim() || null : null,
      });
      setDatos({ ...datos, eventos: [nuevo, ...datos.eventos] });
      setForm(VACIO);
      setAbierto(false);
      setAviso({ clase: "ok", texto: `Evento "${nuevo.nombre}" creado. Ya aparece en la página principal.` });
    } catch (err) {
      fallo(err);
    } finally {
      setOcupado(false);
    }
  };

  const cambiar = async (ev: EventoAdmin, estado: EstadoEvento) => {
    const texto = estado === "CANCELADO" ? `¿Cancelar el evento "${ev.nombre}"? Ya no se mostrará en la página.` : `¿Marcar "${ev.nombre}" como realizado?`;
    if (!window.confirm(texto)) return;
    setOcupado(true);
    setAviso(null);
    try {
      const nuevo = await adminEstadoEvento(ev.id, estado);
      setDatos({ ...datos, eventos: datos.eventos.map((x) => (x.id === nuevo.id ? nuevo : x)) });
    } catch (err) {
      fallo(err);
    } finally {
      setOcupado(false);
    }
  };

  const ahora = Date.now();
  const proximos = datos.eventos.filter((e) => new Date(e.inicio).getTime() >= ahora).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const pasados = datos.eventos.filter((e) => new Date(e.inicio).getTime() < ahora);

  const fila = (e: EventoAdmin) => (
    <li key={e.id} className={e.estado === "CANCELADO" ? "evento-item apagado" : "evento-item"}>
      <FechaEvento inicio={e.inicio} />
      <div className="evento-info">
        <div className="evento-etiquetas">
          <span className="curso-chip">{TIPO_EVENTO[e.tipo]}</span>
          <span className={CLASE_ESTADO[e.estado]}>{ESTADO_LEGIBLE[e.estado]}</span>
        </div>
        <h3>{e.nombre}</h3>
        {e.descripcion && <p>{e.descripcion}</p>}
        <div className="evento-datos">
          <span>
            <IconReloj size={14} /> {horaEvento(e)}
          </span>
          <span>
            <IconLugar size={14} /> {e.lugar}
          </span>
          {e.creador && <span>Creado por {e.creador}</span>}
        </div>
      </div>
      {esDirector && (e.estado === "APROBADO" || e.estado === "PENDIENTE") && (
        <div className="acciones">
          <BotonIcono texto="Marcar como realizado" icono={<IconCheck size={18} />} tono="exito" disabled={ocupado} onClick={() => cambiar(e, "REALIZADO")} />
          <BotonIcono texto="Cancelar evento" icono={<IconCerrar size={18} />} tono="peligro" disabled={ocupado} onClick={() => cambiar(e, "CANCELADO")} />
        </div>
      )}
    </li>
  );

  return (
    <div className="eventos-admin">
      {esDirector ? (
        !abierto && (
          <button className="btn-primary" onClick={() => setAbierto(true)} data-leyenda="Crear un recital, concierto o taller">
            <IconMas size={16} /> Nuevo evento
          </button>
        )
      ) : (
        <p className="notice info">Solo el director puede crear o cambiar eventos. Aquí puedes verlos.</p>
      )}

      {esDirector && abierto && (
        <form className="tarjeta form-usuario" onSubmit={crear}>
          <h2 className="ancho-completo">
            <IconCalendario size={20} /> Nuevo evento
          </h2>
          <label className="ancho-completo">
            NOMBRE
            <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} maxLength={150} placeholder="Concierto de Navidad" required />
          </label>
          <label>
            TIPO
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoEvento })}>
              {(Object.keys(TIPO_EVENTO) as TipoEvento[]).map((t) => (
                <option key={t} value={t}>
                  {TIPO_EVENTO[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            FECHA
            <input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} required />
          </label>
          <label>
            HORA DE INICIO
            <input type="time" value={form.horaInicio} onChange={(e) => setForm({ ...form, horaInicio: e.target.value })} required />
          </label>
          <label>
            HORA DE FIN (opcional)
            <input type="time" value={form.horaFin} onChange={(e) => setForm({ ...form, horaFin: e.target.value })} />
          </label>
          <label>
            LUGAR
            <select value={form.aula} onChange={(e) => setForm({ ...form, aula: e.target.value })} required>
              <option value="">Elige…</option>
              {datos.aulas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
              <option value="otro">Fuera de la academia…</option>
            </select>
          </label>
          {form.aula === "otro" && (
            <label>
              ¿DÓNDE?
              <input value={form.lugar} onChange={(e) => setForm({ ...form, lugar: e.target.value })} maxLength={150} placeholder="Teatro Municipal" required />
            </label>
          )}
          <label className="ancho-completo">
            DESCRIPCIÓN (opcional)
            <textarea rows={3} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Qué se va a presentar, quiénes participan…" />
          </label>
          <div className="ancho-completo grupo-botones">
            <button type="submit" className="btn-primary" disabled={ocupado} data-leyenda="Crea el evento y lo publica en la página principal">
              {ocupado ? "Guardando…" : "Crear evento"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setAbierto(false)} data-leyenda="Cerrar sin guardar">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {aviso && <p className={`notice ${aviso.clase}`}>{aviso.texto}</p>}

      <section>
        <h2 className="eventos-subtitulo">Próximos</h2>
        {proximos.length === 0 ? <p className="muted">No hay eventos próximos.</p> : <ul className="eventos-lista">{proximos.map(fila)}</ul>}
      </section>
      {pasados.length > 0 && (
        <section>
          <h2 className="eventos-subtitulo">Anteriores</h2>
          <ul className="eventos-lista">{pasados.map(fila)}</ul>
        </section>
      )}
    </div>
  );
}
