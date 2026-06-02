"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Leaderboard from "@/components/Leaderboard";

// El juego usa la cámara + WebGL: solo en cliente, sin SSR.
const ZambombaGame = dynamic(() => import("@/components/ZambombaGame"), {
  ssr: false,
  loading: () => (
    <div className="grid aspect-[4/3] w-full max-w-xl place-items-center rounded-3xl bg-black/40 text-amber-300">
      Cargando…
    </div>
  ),
});

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone-950 via-amber-950/40 to-stone-950 text-white">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <header className="mb-8 text-center">
          <h1 className="text-5xl font-black tracking-tight sm:text-7xl">
            <span className="text-amber-400">ZAMBÓ</span>METRO <span className="align-middle">🪘</span>
          </h1>
          <p className="mt-2 text-lg text-amber-100/80">
            ¿Cuánto aguantas <span className="font-bold text-amber-300">dándole al palo</span>?
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-white/50">
            La cámara cuenta tus subidas y bajadas con un modelo de visión. Como pares,
            se acaba. El que más aguanta, manda. El que menos… al muro de la vergüenza.
          </p>
        </header>

        <div className="grid items-start gap-10 lg:grid-cols-2">
          <section>
            <ZambombaGame onSubmitted={() => setRefreshKey((k) => k + 1)} />
            <ol className="mx-auto mt-4 max-w-xl space-y-1 text-sm text-white/50">
              <li>1. Enciende la cámara y ponte de cuerpo entero (hombros y caderas a la vista).</li>
              <li>2. Coge tu zambomba (o lo que tengas) y sube/baja el palo sin parar.</li>
              <li>3. El reloj corre mientras le des. Como pares 2s, game over.</li>
            </ol>
          </section>

          <section>
            <Leaderboard refreshKey={refreshKey} />
          </section>
        </div>

        <footer className="mt-12 text-center text-xs text-white/30">
          Hecho en un hackathon · visión con MoveNet (TensorFlow.js) · 100% en tu navegador
        </footer>
      </div>
    </main>
  );
}
