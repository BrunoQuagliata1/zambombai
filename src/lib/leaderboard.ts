import { createClient, SupabaseClient } from "@supabase/supabase-js";

export type Score = {
  id?: string;
  name: string;
  seconds: number;
  reps: number;
  created_at?: string;
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
if (url && anon) {
  client = createClient(url, anon);
}

export const usingSupabase = !!client;

const TABLE = "scores";
const LS_KEY = "zambometro_scores";

// --- Fallback local (si no hay Supabase configurado) ---
function localRead(): Score[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  } catch {
    return [];
  }
}
function localWrite(scores: Score[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_KEY, JSON.stringify(scores));
}

/** Guarda una puntuación. Devuelve la lista actualizada (top + peores). */
export async function submitScore(s: Score): Promise<void> {
  if (client) {
    await client.from(TABLE).insert({ name: s.name, seconds: s.seconds, reps: s.reps });
    return;
  }
  const all = localRead();
  all.push({ ...s, id: crypto.randomUUID(), created_at: new Date().toISOString() });
  localWrite(all);
}

/** Mejores marcas (más aguante primero). */
export async function topScores(limit = 10): Promise<Score[]> {
  if (client) {
    const { data } = await client
      .from(TABLE)
      .select("*")
      .order("seconds", { ascending: false })
      .limit(limit);
    return data ?? [];
  }
  return localRead()
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, limit);
}

/** Los más paquetes (menos aguante). */
export async function worstScores(limit = 3): Promise<Score[]> {
  if (client) {
    const { data } = await client
      .from(TABLE)
      .select("*")
      .order("seconds", { ascending: true })
      .limit(limit);
    return data ?? [];
  }
  return localRead()
    .sort((a, b) => a.seconds - b.seconds)
    .slice(0, limit);
}
