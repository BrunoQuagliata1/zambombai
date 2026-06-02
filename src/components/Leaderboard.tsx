"use client";

import { useEffect, useState } from "react";
import { topScores, worstScores, usingSupabase, type Score } from "@/lib/leaderboard";

const MEDAL = ["🥇", "🥈", "🥉"];

export default function Leaderboard({ refreshKey }: { refreshKey: number }) {
  const [top, setTop] = useState<Score[]>([]);
  const [worst, setWorst] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const [t, w] = await Promise.all([topScores(10), worstScores(3)]);
      if (!alive) return;
      setTop(t);
      setWorst(w);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      <div className="rounded-3xl bg-white/5 p-5 ring-1 ring-amber-500/30">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-black text-amber-400">
          🏆 Los que más aguantan
        </h2>
        {loading ? (
          <p className="text-white/50">Cargando ranking…</p>
        ) : top.length === 0 ? (
          <p className="text-white/50">Nadie ha tocado todavía. Sé el primero. 🪘</p>
        ) : (
          <ol className="space-y-1">
            {top.map((s, i) => (
              <li
                key={s.id ?? i}
                className="flex items-center justify-between rounded-xl px-3 py-2 odd:bg-white/5"
              >
                <span className="flex items-center gap-3">
                  <span className="w-7 text-center text-lg">{MEDAL[i] ?? i + 1}</span>
                  <span className="font-semibold text-white">{s.name}</span>
                </span>
                <span className="text-right">
                  <span className="font-mono text-lg font-black text-amber-300 tabular-nums">
                    {s.seconds.toFixed(1)}s
                  </span>
                  <span className="ml-2 text-xs text-white/40">{s.reps} reps</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {worst.length > 0 && (
        <div className="rounded-3xl bg-white/5 p-5 ring-1 ring-red-500/20">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-black text-red-400">
            💀 Hall of the shame · los más paquetes
          </h2>
          <ol className="space-y-1">
            {worst.map((s, i) => (
              <li
                key={s.id ?? i}
                className="flex items-center justify-between rounded-xl px-3 py-2 odd:bg-white/5"
              >
                <span className="font-semibold text-white/80">{s.name}</span>
                <span className="font-mono text-red-300 tabular-nums">{s.seconds.toFixed(1)}s</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="text-center text-xs text-white/30">
        {usingSupabase
          ? "Ranking global en tiempo real ⚡"
          : "Modo local (sin Supabase): el ranking solo vive en este navegador."}
      </p>
    </div>
  );
}
