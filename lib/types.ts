export type Paneton = {
  id: number;
  nombre: string;
  descripcion: string;
  orden: number;
  imagen_url: string | null;
  /** Cantidad de calificaciones recibidas. */
  total_votos: number;
  /** Suma de las notas (1-10). */
  suma_puntos: number;
};

/** Notas del votante: { "<paneton_id>": nota }. */
export type MisNotas = Record<string, number>;

export type EstadoVotante =
  | { registrado: false }
  | { registrado: true; username: string; calificaciones: MisNotas };

export type RegistroResultado =
  | { ok: true; username: string }
  | { ok: false; codigo: "usuario_existe" | "usuario_invalido" | "datos_invalidos" };

export type CalificarResultado =
  | { ok: true; paneton_id: number; puntaje: number; total_votos: number; suma_puntos: number }
  | { ok: false; codigo: "paneton_no_existe" | "datos_invalidos" | "no_registrado" };

export const NOTA_MIN = 1;
export const NOTA_MAX = 10;

/** Promedio de notas o null si aún no hay calificaciones. */
export function promedio(p: Pick<Paneton, "total_votos" | "suma_puntos">): number | null {
  return p.total_votos > 0 ? p.suma_puntos / p.total_votos : null;
}

/** Orden de ranking: mejor promedio, luego más notas, luego número de panetón. */
export function porRanking(a: Paneton, b: Paneton): number {
  return (promedio(b) ?? -1) - (promedio(a) ?? -1) || b.total_votos - a.total_votos || a.orden - b.orden;
}

/** Respuesta del panel privado de resultados (RPC panel_resultados). */
export type PanelResultado =
  | { ok: false }
  | {
      ok: true;
      inscritos: number;
      notas: number;
      catadores: { username: string; catados: number }[];
      panetones: (Pick<Paneton, "id" | "nombre" | "orden" | "total_votos" | "suma_puntos"> & { marca?: string })[];
    };

/** Configuración privada de marcas (RPC config_obtener). */
export type ConfigItem = { id: number; orden: number; activo: boolean; total_votos: number; marca: string };
export type ConfigResultado = { ok: false } | { ok: true; panetones: ConfigItem[] };
