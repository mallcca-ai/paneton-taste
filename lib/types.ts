export type Paneton = {
  id: number;
  nombre: string;
  descripcion: string;
  orden: number;
  imagen_url: string | null;
  total_votos: number;
};

export type EstadoVotante =
  | { registrado: false }
  | { registrado: true; username: string; paneton_id: number | null };

export type RegistroResultado =
  | { ok: true; username: string }
  | { ok: false; codigo: "usuario_existe" | "usuario_invalido" | "datos_invalidos" };

export type VotarResultado =
  | { ok: true; paneton_id: number; total_votos: number }
  | { ok: false; codigo: "ya_voto"; paneton_id: number | null }
  | { ok: false; codigo: "paneton_no_existe" | "datos_invalidos" | "no_registrado" };
