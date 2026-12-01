const VOTER_KEY = "paneton-taste:voter-id";
const VOTE_KEY = "paneton-taste:voto";

export type VotoGuardado = { panetonId: number; nombre: string; fecha: string };

function uuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Respaldo para contextos no seguros (http en red local)
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Identificador anónimo y persistente de este navegador. */
export function getVoterId(): string {
  let id = localStorage.getItem(VOTER_KEY);
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    id = uuidV4();
    localStorage.setItem(VOTER_KEY, id);
  }
  return id;
}

export function getVotoGuardado(): VotoGuardado | null {
  try {
    const raw = localStorage.getItem(VOTE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VotoGuardado;
    return typeof parsed.panetonId === "number" ? parsed : null;
  } catch {
    return null;
  }
}

export function guardarVoto(voto: VotoGuardado): void {
  localStorage.setItem(VOTE_KEY, JSON.stringify(voto));
}
