import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  adminResumen,
  docResumen,
  esAdministrativo,
  esDocente,
  esEstudiante,
  estEventos,
  estPrestamos,
  estResumen,
  type Sesion,
} from "../api";
import { IconAlerta, IconCalendario, IconCampana, IconDinero, IconMicrofono, IconNota, IconReloj, IconUsuario } from "./Icons";
import { ConLeyenda } from "./Leyenda";
import { bs, diaCorto } from "./admin/util";

type Aviso = { id: string; titulo: string; detalle: string; seccion: string; icono: ReactNode; urgente?: boolean };

export function irASeccion(seccion: string) {
  window.dispatchEvent(new CustomEvent("ir-seccion", { detail: seccion }));
}

export function useIrASeccion(cambiar: (seccion: never) => void) {
  useEffect(() => {
    const escuchar = (e: Event) => cambiar((e as CustomEvent<string>).detail as never);
    window.addEventListener("ir-seccion", escuchar);
    return () => window.removeEventListener("ir-seccion", escuchar);
  }, [cambiar]);
}

const plural = (n: number, uno: string, varios: string) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

async function cargarAvisos(sesion: Sesion): Promise<Aviso[]> {
  const avisos: Aviso[] = [];

  if (esAdministrativo(sesion)) {
    const r = await adminResumen();
    if (r.pagosPorVerificar)
      avisos.push({ id: "pv", titulo: "Pagos por verificar", detalle: `${plural(r.pagosPorVerificar, "comprobante espera", "comprobantes esperan")} revisión`, seccion: "pagos", icono: <IconDinero size={18} />, urgente: true });
    if (r.cuotasVencidas)
      avisos.push({ id: "cv", titulo: "Cuotas vencidas", detalle: plural(r.cuotasVencidas, "cuota vencida", "cuotas vencidas"), seccion: "pagos", icono: <IconAlerta size={18} />, urgente: true });
    if (r.clasesPruebaProgramadas)
      avisos.push({ id: "cp", titulo: "Clases de prueba", detalle: plural(r.clasesPruebaProgramadas, "clase programada", "clases programadas"), seccion: "clases", icono: <IconCalendario size={18} /> });
    if (r.prospectosNuevos)
      avisos.push({ id: "pn", titulo: "Interesados nuevos", detalle: plural(r.prospectosNuevos, "persona pidió", "personas pidieron") + " información", seccion: "clases", icono: <IconUsuario size={18} /> });
    if (r.prestamosAtrasados)
      avisos.push({ id: "pa", titulo: "Instrumentos atrasados", detalle: plural(r.prestamosAtrasados, "préstamo atrasado", "préstamos atrasados"), seccion: "reportes", icono: <IconMicrofono size={18} />, urgente: true });
  }

  if (esEstudiante(sesion)) {
    const [r, prestamos, eventos] = await Promise.all([estResumen(), estPrestamos(), estEventos()]);
    if (r.cuotasVencidas)
      avisos.push({ id: "cv", titulo: "Tienes cuotas vencidas", detalle: `${plural(r.cuotasVencidas, "cuota", "cuotas")} · ${bs(r.montoPorPagar)} por pagar`, seccion: "pagos", icono: <IconAlerta size={18} />, urgente: true });
    else if (r.cuotasPendientes)
      avisos.push({ id: "cp", titulo: "Cuotas pendientes", detalle: `${plural(r.cuotasPendientes, "cuota", "cuotas")} · ${bs(r.montoPorPagar)}`, seccion: "pagos", icono: <IconDinero size={18} /> });
    if (r.comprobantesEnRevision)
      avisos.push({ id: "cr", titulo: "Comprobante en revisión", detalle: "Secretaría está revisando tu pago", seccion: "pagos", icono: <IconDinero size={18} /> });
    if (r.proximaClase)
      avisos.push({ id: "pc", titulo: "Próxima clase", detalle: `${r.proximaClase.curso} · ${diaCorto(r.proximaClase.dia)} ${r.proximaClase.horaInicio.slice(0, 5)} · ${r.proximaClase.aula}`, seccion: "horario", icono: <IconReloj size={18} /> });
    const atrasados = prestamos.filter((p) => p.estado === "ATRASADO").length;
    if (atrasados)
      avisos.push({ id: "pa", titulo: "Devuelve tu instrumento", detalle: plural(atrasados, "préstamo atrasado", "préstamos atrasados"), seccion: "prestamos", icono: <IconMicrofono size={18} />, urgente: true });
    const limite = Date.now() + 14 * 86400000;
    const proximos = eventos.filter((e) => {
      const t = new Date(e.inicio).getTime();
      return t >= Date.now() && t <= limite;
    });
    if (proximos.length)
      avisos.push({ id: "ev", titulo: "Eventos cercanos", detalle: proximos.length === 1 ? proximos[0].nombre : `${proximos.length} eventos en las próximas 2 semanas`, seccion: "eventos", icono: <IconCalendario size={18} /> });
  }

  if (esDocente(sesion)) {
    const r = await docResumen();
    if (r.evaluacionesSinCalificar)
      avisos.push({ id: "es", titulo: "Notas por poner", detalle: plural(r.evaluacionesSinCalificar, "evaluación sin calificar", "evaluaciones sin calificar"), seccion: "evaluaciones", icono: <IconNota size={18} />, urgente: true });
    if (r.clasesHoy)
      avisos.push({ id: "ch", titulo: "Clases de hoy", detalle: `${plural(r.clasesHoy, "clase", "clases")} · no olvides la asistencia`, seccion: "asistencia", icono: <IconCalendario size={18} /> });
    if (r.proximaClase)
      avisos.push({ id: "pc", titulo: "Próxima clase", detalle: `${r.proximaClase.curso} · ${diaCorto(r.proximaClase.dia)} ${r.proximaClase.horaInicio.slice(0, 5)} · ${r.proximaClase.aula}`, seccion: "horario", icono: <IconReloj size={18} /> });
  }

  return avisos;
}

const firma = (avisos: Aviso[]) => avisos.map((a) => `${a.id}:${a.detalle}`).join("|");

function leerVistos(): string {
  try {
    return localStorage.getItem("avisos-vistos") ?? "";
  } catch {
    return "";
  }
}

export default function Notificaciones({ sesion }: { sesion: Sesion }) {
  const [abierto, setAbierto] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [error, setError] = useState(false);
  const [vistos, setVistos] = useState(leerVistos);
  const caja = useRef<HTMLDivElement>(null);

  const cargar = useCallback(() => {
    setError(false);
    cargarAvisos(sesion)
      .then(setAvisos)
      .catch(() => setError(true));
  }, [sesion]);

  useEffect(() => {
    cargar();
    const intervalo = window.setInterval(cargar, 60000);
    return () => window.clearInterval(intervalo);
  }, [cargar]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  const nuevos = avisos && firma(avisos) !== vistos ? avisos.length : 0;

  const alternar = () => {
    const abrir = !abierto;
    setAbierto(abrir);
    if (abrir) {
      cargar();
      if (avisos) {
        const f = firma(avisos);
        setVistos(f);
        try {
          localStorage.setItem("avisos-vistos", f);
        } catch {
          return;
        }
      }
    }
  };

  const ir = (seccion: string) => {
    setAbierto(false);
    irASeccion(seccion);
  };

  return (
    <div className="notif" ref={caja}>
      <ConLeyenda texto="Notificaciones">
        <button className="square-btn" aria-label="Notificaciones" aria-expanded={abierto} onClick={alternar}>
          <IconCampana size={20} />
          {nuevos > 0 && <span className="notif-globo">{nuevos}</span>}
        </button>
      </ConLeyenda>
      {abierto && (
        <div className="notif-caja" role="dialog" aria-label="Notificaciones">
          <header>
            <strong>Notificaciones</strong>
            <small>{avisos ? plural(avisos.length, "aviso", "avisos") : ""}</small>
          </header>
          {error && <p className="notif-vacio">No se pudieron cargar los avisos.</p>}
          {!error && !avisos && <p className="notif-vacio">Cargando…</p>}
          {avisos && avisos.length === 0 && <p className="notif-vacio">Todo al día. No tienes avisos pendientes.</p>}
          {avisos && avisos.length > 0 && (
            <ul>
              {avisos.map((a) => (
                <li key={a.id}>
                  <button className={a.urgente ? "urgente" : ""} onClick={() => ir(a.seccion)}>
                    <span className="notif-icono">{a.icono}</span>
                    <span>
                      <strong>{a.titulo}</strong>
                      <small>{a.detalle}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
