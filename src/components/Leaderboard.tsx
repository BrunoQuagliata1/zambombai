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
    <div className="w-full space-y-4">
      <div className="rounded-[2rem] border border-white/10 bg-[#160e0a] p-6 shadow-[0_30px_90px_rgba(0,0,0,0.32)]">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.26em] text-[var(--ember)]">
              Ranking
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-[-0.05em] text-[var(--bone)]">
              Los que más aguantan
            </h2>
          </div>
          <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-white/50">
            Top 10
          </span>
        </div>
        {loading ? (
          <p className="rounded-2xl bg-white/5 px-4 py-5 text-white/50">Cargando ranking…</p>
        ) : top.length === 0 ? (
          <p className="rounded-2xl bg-white/5 px-4 py-5 text-white/50">
            Nadie ha tocado todavía. Primer zambombazo, primera leyenda.
          </p>
        ) : (
          <ol className="space-y-2">
            {top.map((s, i) => (
              <li
                key={s.id ?? i}
                className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/5"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-black/30 text-center text-lg">
                    {MEDAL[i] ?? i + 1}
                  </span>
                  <span className="font-bold text-[var(--bone)]">{s.name}</span>
                </span>
                <span className="text-right">
                  <span className="font-mono text-lg font-black text-[var(--ember)] tabular-nums">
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
        <div className="rounded-[2rem] border border-[#b75322]/25 bg-[#1a0d09] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#ff7a45]">
            Muro de la vergüenza
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-[-0.04em] text-[var(--bone)]">
            Los que soltaron el palo demasiado pronto
          </h2>
          <ol className="mt-5 space-y-2">
            {worst.map((s, i) => (
              <li
                key={s.id ?? i}
                className="flex items-center justify-between rounded-2xl bg-black/20 px-4 py-3 ring-1 ring-white/5"
              >
                <span className="font-semibold text-white/75">
                  {i + 1}. {s.name}
                </span>
                <span className="font-mono text-[#ff9a70] tabular-nums">
                  {s.seconds.toFixed(1)}s
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="px-2 text-center text-xs text-white/40">
        {usingSupabase
          ? "Ranking global en tiempo real."
          : "Modo local (sin Supabase): el ranking solo vive en este navegador."}
      </p>
    </div>
  );
}
