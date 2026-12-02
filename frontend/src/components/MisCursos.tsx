import { useMemo, useState, type ReactNode } from "react";
import type { HorarioItem } from "../api";
import { IconBuscar, IconCuadricula, IconLista, IconReloj, IconUsuario, IconVolver } from "./Icons";
import { ConLeyenda } from "./Leyenda";
import { diaCorto } from "./admin/util";

export type CursoVista = {
  id: number;
  nombre: string;
  etiqueta: string;
  persona: string;
  personaRol: string;
  activo: boolean;
  estado: string;
  progreso: number | null;
  progresoTexto: string;
  dato: { titulo: string; valor: string };
  horarios: HorarioItem[];
  pie: string;
};

export type AccionCurso = { texto: string; icono: ReactNode; ir: () => void };

type Props = {
  cursos: CursoVista[];
  acciones: AccionCurso[];
  vacio: string;
};

type Filtro = "todos" | "activos" | "otros";
type Orden = "nombre" | "progreso";
type Vista = "tarjetas" | "lista";

const ORDEN_DIAS = ["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES", "SABADO", "DOMINGO"];
const DIA_LARGO: Record<string, string> = {
  LUNES: "Lunes", MARTES: "Martes", MIERCOLES: "Miércoles", JUEVES: "Jueves", VIERNES: "Viernes", SABADO: "Sábado", DOMINGO: "Domingo",
};

function leerVista(): Vista {
  try {
    return localStorage.getItem("vista-cursos") === "lista" ? "lista" : "tarjetas";
  } catch {
    return "tarjetas";
  }
}

export function proximaClase(horarios: HorarioItem[]): string | null {
  if (horarios.length === 0) return null;
  const ahora = new Date();
  const hoy = (ahora.getDay() + 6) % 7;
  const minutos = ahora.getHours() * 60 + ahora.getMinutes();
  let mejor: { h: HorarioItem; falta: number } | null = null;
  for (const h of horarios) {
    const dia = ORDEN_DIAS.indexOf(h.dia);
    if (dia < 0) continue;
    const [hh, mm] = h.horaInicio.split(":").map(Number);
    let falta = ((dia - hoy + 7) % 7) * 1440 + hh * 60 + mm - minutos;
    if (falta < 0) falta += 7 * 1440;
    if (!mejor || falta < mejor.falta) mejor = { h, falta };
  }
  if (!mejor) return null;
  const cuando = mejor.falta < 1440 - minutos && ORDEN_DIAS.indexOf(mejor.h.dia) === hoy ? "Hoy" : DIA_LARGO[mejor.h.dia];
  return `${cuando} ${mejor.h.horaInicio.slice(0, 5)} · ${mejor.h.aula}`;
}

function tono(id: number): number {
  return (id * 137 + 200) % 360;
}

function Patron({ id }: { id: number }) {
  const h = tono(id);
  const colores = [`hsl(${h} 75% 55%)`, `hsl(${(h + 40) % 360} 80% 60%)`, `hsl(${(h + 200) % 360} 70% 55%)`, `hsl(${(h + 320) % 360} 75% 62%)`];
  const figuras: ReactNode[] = [];
  for (let f = 0; f < 3; f++) {
    for (let c = 0; c < 8; c++) {
      const k = (id * 7 + f * 5 + c * 3) % 4;
      const x = c * 40;
      const y = f * 40;
      const color = colores[(f + c + id) % 4];
      if (k === 0) figuras.push(<circle key={`${f}-${c}`} cx={x + 20} cy={y + 20} r={16} fill={color} />);
      else if (k === 1) figuras.push(<path key={`${f}-${c}`} d={`M${x} ${y + 40}L${x + 20} ${y}L${x + 40} ${y + 40}Z`} fill={color} />);
      else if (k === 2) figuras.push(<rect key={`${f}-${c}`} x={x + 4} y={y + 4} width={32} height={32} rx={6} fill={color} />);
      else figuras.push(<path key={`${f}-${c}`} d={`M${x} ${y}A40 40 0 0 1 ${x + 40} ${y + 40}L${x} ${y + 40}Z`} fill={color} />);
    }
  }
  return (
    <svg className="curso-patron" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="120" fill={`hsl(${h} 45% 22%)`} />
      {figuras}
    </svg>
  );
}

function Barra({ valor }: { valor: number | null }) {
  const v = valor == null ? 0 : Math.max(0, Math.min(100, valor));
  return (
    <div className="curso-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}

function Anillo({ valor }: { valor: number | null }) {
  const v = valor == null ? 0 : Math.max(0, Math.min(100, valor));
  const r = 26;
  const largo = 2 * Math.PI * r;
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" className="curso-anillo" aria-hidden="true">
      <circle cx="32" cy="32" r={r} className="fondo" />
      <circle cx="32" cy="32" r={r} className="valor" strokeDasharray={largo} strokeDashoffset={largo * (1 - v / 100)} />
      <text x="32" y="37" textAnchor="middle">{valor == null ? "—" : `${Math.round(v)}%`}</text>
    </svg>
  );
}

function iniciales(nombre: string): string {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function Detalle({ curso, acciones, onVolver }: { curso: CursoVista; acciones: AccionCurso[]; onVolver: () => void }) {
  const siguiente = proximaClase(curso.horarios);
  return (
    <div className="curso-pagina">
      <button className="btn-ghost curso-volver" onClick={onVolver}>
        <IconVolver size={16} /> Mis cursos
      </button>

      <section className="curso-cabecera">
        <div className="curso-cabecera-fondo">
          <Patron id={curso.id} />
        </div>
        <div className="curso-cabecera-info">
          <span className="curso-chip">{curso.etiqueta}</span>
          <h2>{curso.nombre}</h2>
          <div className="curso-persona">
            <span className="curso-avatar">{iniciales(curso.persona)}</span>
            <div>
              <small>{curso.personaRol}</small>
              <strong>{curso.persona}</strong>
            </div>
          </div>
        </div>
        <div className="curso-indicadores">
          <div className="curso-indicador naranja">
            <Anillo valor={curso.progreso} />
            <div>
              <small>PROGRESO</small>
              <strong>{curso.progresoTexto}</strong>
            </div>
          </div>
          <div className="curso-indicador">
            <small>PRÓXIMA CLASE</small>
            <strong>{siguiente ?? "Sin horario"}</strong>
          </div>
          <div className="curso-indicador">
            <small>{curso.dato.titulo.toUpperCase()}</small>
            <strong>{curso.dato.valor}</strong>
          </div>
        </div>
      </section>

      <div className="curso-cuerpo">
        <section className="tarjeta">
          <h3>Horario</h3>
          {curso.horarios.length === 0 ? (
            <p className="muted">Este curso todavía no tiene horarios.</p>
          ) : (
            <ul className="lista-simple horarios">
              {curso.horarios.map((h, i) => (
                <li key={i}>
                  <strong>{DIA_LARGO[h.dia] ?? h.dia}</strong> {h.horaInicio.slice(0, 5)}–{h.horaFin.slice(0, 5)}{" "}
                  <span className="sub">{h.aula}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="sub">{curso.pie}</p>
        </section>
        <section className="tarjeta">
          <h3>Ir a</h3>
          <div className="curso-accesos">
            {acciones.map((a) => (
              <button key={a.texto} className="curso-acceso" onClick={a.ir}>
                {a.icono}
                <span>{a.texto}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function MisCursos({ cursos, acciones, vacio }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [orden, setOrden] = useState<Orden>("nombre");
  const [vista, setVista] = useState<Vista>(leerVista);
  const [buscar, setBuscar] = useState("");
  const [abierto, setAbierto] = useState<number | null>(null);

  const cambiarVista = (v: Vista) => {
    setVista(v);
    try {
      localStorage.setItem("vista-cursos", v);
    } catch {
      return;
    }
  };

  const visibles = useMemo(() => {
    const texto = buscar.trim().toLowerCase();
    return cursos
      .filter((c) => (filtro === "todos" ? true : filtro === "activos" ? c.activo : !c.activo))
      .filter((c) => !texto || `${c.nombre} ${c.etiqueta} ${c.persona}`.toLowerCase().includes(texto))
      .sort((a, b) =>
        orden === "nombre" ? a.nombre.localeCompare(b.nombre) : (b.progreso ?? -1) - (a.progreso ?? -1),
      );
  }, [cursos, filtro, orden, buscar]);

  const elegido = cursos.find((c) => c.id === abierto);
  if (elegido) return <Detalle curso={elegido} acciones={acciones} onVolver={() => setAbierto(null)} />;

  if (cursos.length === 0) return <p className="muted">{vacio}</p>;

  return (
    <div className="mis-cursos">
      <div className="mis-cursos-barra">
        <select value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)} aria-label="Filtrar cursos">
          <option value="todos">Todos</option>
          <option value="activos">En curso</option>
          <option value="otros">Terminados o inactivos</option>
        </select>
        <label className="mis-cursos-buscar">
          <IconBuscar size={16} />
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar" aria-label="Buscar curso" />
        </label>
        <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} aria-label="Ordenar cursos">
          <option value="nombre">Ordenar por nombre</option>
          <option value="progreso">Ordenar por progreso</option>
        </select>
        <div className="mis-cursos-vista" role="group" aria-label="Vista">
          <ConLeyenda texto="Ver en tarjetas">
            <button className={vista === "tarjetas" ? "activo" : ""} onClick={() => cambiarVista("tarjetas")} aria-label="Ver en tarjetas">
              <IconCuadricula size={16} />
            </button>
          </ConLeyenda>
          <ConLeyenda texto="Ver en lista">
            <button className={vista === "lista" ? "activo" : ""} onClick={() => cambiarVista("lista")} aria-label="Ver en lista">
              <IconLista size={16} />
            </button>
          </ConLeyenda>
        </div>
      </div>

      {visibles.length === 0 ? (
        <p className="muted">No hay cursos que coincidan.</p>
      ) : (
        <div className={vista === "tarjetas" ? "cursos-grilla" : "cursos-lista"}>
          {visibles.map((c) => (
            <button key={c.id} className={c.activo ? "curso-card" : "curso-card apagada"} onClick={() => setAbierto(c.id)}>
              <Patron id={c.id} />
              <div className="curso-card-cuerpo">
                <span className="curso-chip">{c.etiqueta}</span>
                <h3>{c.nombre}</h3>
                <div className="curso-card-sub">
                  <span>
                    <IconUsuario size={14} /> {c.persona}
                  </span>
                  {c.horarios.length > 0 && (
                    <span>
                      <IconReloj size={14} /> {c.horarios.map((h) => diaCorto(h.dia)).join(", ")}
                    </span>
                  )}
                </div>
                <div className="curso-card-progreso">
                  <Barra valor={c.progreso} />
                  <small>{c.progresoTexto}</small>
                </div>
                {!c.activo && <span className="pill off">{c.estado}</span>}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
