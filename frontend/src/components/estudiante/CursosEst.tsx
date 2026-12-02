import { estAsistencia, estCursos, estEvaluaciones, type CursoEstudiante } from "../../api";
import Estado from "../admin/Estado";
import { useCarga } from "../admin/useCarga";
import { bs, fecha } from "../admin/util";
import { IconCalendario, IconLibro, IconNota, IconReloj } from "../Icons";
import MisCursos, { type CursoVista } from "../MisCursos";
import type { SeccionEst } from "./PanelEstudiante";

type Props = { onExpira: () => void; irA: (s: SeccionEst) => void };

const ESTADO_LEGIBLE: Record<CursoEstudiante["estadoInscripcion"], string> = {
  ACTIVA: "Activa",
  INACTIVA: "Inactiva",
  RETIRADA: "Retirada",
  FINALIZADA: "Finalizada",
};

const cargar = () => Promise.all([estCursos(), estAsistencia(), estEvaluaciones()]);

export default function CursosEst({ onExpira, irA }: Props) {
  const { datos, error, cargando, recargar } = useCarga(cargar, onExpira);

  if (!datos) return <Estado cargando={cargando} error={error} onReintentar={recargar} />;
  const [cursos, asistencias, notas] = datos;

  const vista: CursoVista[] = cursos.map((c) => {
    const mias = asistencias.filter((a) => a.curso === c.curso && a.estado !== "LICENCIA");
    const presentes = mias.filter((a) => a.estado === "PRESENTE" || a.estado === "TARDANZA").length;
    const porcentaje = mias.length === 0 ? null : (presentes * 100) / mias.length;
    const calificadas = notas.filter((n) => n.curso === c.curso && n.nota != null);
    const promedio =
      calificadas.length === 0 ? null : calificadas.reduce((s, n) => s + (n.nota ?? 0), 0) / calificadas.length;
    return {
      id: c.idInscripcion,
      nombre: c.curso,
      etiqueta: c.nivel ?? "Sin nivel",
      persona: c.docente,
      personaRol: "Docente",
      activo: c.estadoInscripcion === "ACTIVA",
      estado: ESTADO_LEGIBLE[c.estadoInscripcion],
      progreso: porcentaje,
      progresoTexto: porcentaje == null ? "Sin asistencias todavía" : `${Math.round(porcentaje)}% de asistencia`,
      dato: { titulo: "Promedio", valor: promedio == null ? "Sin notas" : `${promedio.toFixed(1)} / 100` },
      horarios: c.horarios,
      pie: `Inscrito el ${fecha(c.fechaInscripcion)} · Mensualidad ${bs(c.costoMensual)} · ${ESTADO_LEGIBLE[c.estadoInscripcion]}`,
    };
  });

  return (
    <MisCursos
      cursos={vista}
      vacio="Todavía no estás inscrito en ningún curso."
      acciones={[
        { texto: "Material de apoyo", icono: <IconLibro size={20} />, ir: () => irA("material") },
        { texto: "Asistencia y notas", icono: <IconNota size={20} />, ir: () => irA("academico") },
        { texto: "Mi horario", icono: <IconReloj size={20} />, ir: () => irA("horario") },
        { texto: "Eventos", icono: <IconCalendario size={20} />, ir: () => irA("eventos") },
      ]}
    />
  );
}
