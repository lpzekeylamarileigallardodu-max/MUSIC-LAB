import { docAlumnos, docCursos, type AlumnoCurso, type CursoDocente } from "../../api";
import Estado from "../admin/Estado";
import { useCarga } from "../admin/useCarga";
import { IconCalendario, IconLibro, IconNota, IconUsuario } from "../Icons";
import MisCursos, { type CursoVista } from "../MisCursos";
import type { SeccionDoc } from "./PanelDocente";

type Props = { onExpira: () => void; irA: (s: SeccionDoc) => void; docente: string };

const cargar = async (): Promise<[CursoDocente[], AlumnoCurso[][]]> => {
  const cursos = await docCursos();
  const alumnos = await Promise.all(cursos.map((c) => docAlumnos(c.idCurso).catch(() => [] as AlumnoCurso[])));
  return [cursos, alumnos];
};

function promedio(valores: (number | null)[]): number | null {
  const v = valores.filter((x): x is number => x != null);
  return v.length === 0 ? null : v.reduce((a, b) => a + b, 0) / v.length;
}

export default function CursosDoc({ onExpira, irA, docente }: Props) {
  const { datos, error, cargando, recargar } = useCarga(cargar, onExpira);

  if (!datos) return <Estado cargando={cargando} error={error} onReintentar={recargar} />;
  const [cursos, alumnos] = datos;

  const vista: CursoVista[] = cursos.map((c, i) => {
    const asistencia = promedio(alumnos[i].map((a) => a.asistenciaPorcentaje));
    const nota = promedio(alumnos[i].map((a) => a.promedio));
    return {
      id: c.idCurso,
      nombre: c.curso,
      etiqueta: c.nivel ?? "Sin nivel",
      persona: docente,
      personaRol: "Docente",
      activo: c.activo,
      estado: c.activo ? "Activo" : "Inactivo",
      progreso: asistencia,
      progresoTexto: asistencia == null ? "Sin asistencias todavía" : `${Math.round(asistencia)}% de asistencia del grupo`,
      dato: {
        titulo: "Alumnos",
        valor: `${c.alumnosActivos} activos${nota == null ? "" : ` · prom. ${nota.toFixed(1)}`}`,
      },
      horarios: c.horarios,
      pie: c.alumnosActivos === 1 ? "1 alumno activo" : `${c.alumnosActivos} alumnos activos`,
    };
  });

  return (
    <MisCursos
      cursos={vista}
      vacio="Todavía no tienes cursos asignados."
      acciones={[
        { texto: "Mis alumnos", icono: <IconUsuario size={20} />, ir: () => irA("alumnos") },
        { texto: "Tomar asistencia", icono: <IconCalendario size={20} />, ir: () => irA("asistencia") },
        { texto: "Evaluaciones", icono: <IconNota size={20} />, ir: () => irA("evaluaciones") },
        { texto: "Material de apoyo", icono: <IconLibro size={20} />, ir: () => irA("material") },
      ]}
    />
  );
}
