"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Leaderboard from "@/components/Leaderboard";

// El juego usa la cámara + WebGL: solo en cliente, sin SSR.
const ZambombaGame = dynamic(() => import("@/components/ZambombaGame"), {
  ssr: false,
  loading: () => (
    <div className="grid aspect-[4/3] w-full place-items-center rounded-[2rem] bg-black/50 text-[var(--ember)] ring-1 ring-white/10">
      Preparando el detector…
    </div>
  ),
});

const STEPS = [
  {
    label: "01",
    title: "La cámara lee el cuerpo",
    body: "MoveNet localiza hombros, caderas y muñecas en tu navegador. Sin subir video, sin trucos.",
  },
  {
    label: "02",
    title: "El palo marca el ritmo",
    body: "Cada subida y bajada valida un zambombazo. El reloj no perdona las pausas.",
  },
  {
    label: "03",
    title: "El ranking dicta sentencia",
    body: "Aguanta, guarda tu marca y presume. O entra directo al muro de la vergüenza.",
  },
];

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main className="min-h-screen overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <section className="hero-grain relative isolate min-h-screen px-5 py-6 sm:px-8">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(246,162,26,0.22),transparent_34rem),linear-gradient(180deg,#20120b_0%,#120c09_58%,#090604_100%)]" />
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-7xl flex-col">
          <nav className="hero-enter flex items-center justify-between border-b border-white/10 pb-5 text-sm text-white/60">
            <a href="#" className="font-black tracking-[0.32em] text-[var(--bone)]">
              ZAMBÓMETRO
            </a>
            <a
              href="#jugar"
              className="rounded-full border border-white/20 px-4 py-2 text-[var(--bone)] transition hover:border-[var(--ember)] hover:bg-[var(--ember)] hover:text-[var(--ink)]"
            >
              Jugar ahora
            </a>
          </nav>

          <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.72fr)]">
            <div className="hero-enter max-w-4xl">
              <p className="mb-5 text-sm font-bold uppercase tracking-[0.28em] text-[var(--ember)]">
                Visión artificial · zambombazos reales
              </p>
              <h1 className="max-w-5xl text-[clamp(4.2rem,13vw,12.5rem)] font-black leading-[0.78] tracking-[-0.09em] text-[var(--bone)]">
                DALE AL PALO.
              </h1>
              <p className="mt-8 max-w-2xl text-2xl leading-tight text-white/80 sm:text-4xl">
                Un juego de cámara que mide cuánto aguantas tocando la zambomba. Sube,
                baja, no pares. Si flojeas, el modelo te delata.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#jugar"
                  className="inline-flex items-center justify-center rounded-full bg-[var(--ember)] px-7 py-4 text-lg font-black text-[var(--ink)] shadow-[0_22px_60px_rgba(246,162,26,0.25)] transition hover:scale-[1.02] hover:bg-[#ffc247] active:scale-[0.98]"
                >
                  Abrir el Zambómetro
                </a>
                <a
                  href="#como-funciona"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 px-7 py-4 text-lg font-bold text-[var(--bone)] transition hover:border-white/40 hover:bg-white/10 active:scale-[0.98]"
                >
                  Cómo detecta los zambombazos
                </a>
              </div>
            </div>

            <div className="hero-enter-delayed relative">
              <div className="slow-drift relative overflow-hidden rounded-[2.5rem] border border-white/12 bg-black shadow-[0_40px_120px_rgba(0,0,0,0.55)]">
                <video
                  className="aspect-[3/4] h-full w-full object-cover opacity-90"
                  src="/zambomba-demo.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.05),rgba(0,0,0,0.62))]" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.26em] text-[var(--ember)]">
                    Demo real
                  </p>
                  <p className="mt-2 text-3xl font-black leading-none text-[var(--bone)]">
                    El palo sube. El ranking escucha.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-enter-delayed grid gap-3 border-t border-white/10 pt-5 text-sm text-white/60 sm:grid-cols-3">
            <p>Sin descargar nada. Solo navegador, cámara y algo de dignidad.</p>
            <p>El video no sale de tu dispositivo: el modelo corre en local.</p>
            <p>Dos segundos parado y se acaba la fiesta.</p>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-[0.28em] text-[var(--ember)]">
              El detector
            </p>
            <h2 className="mt-4 text-5xl font-black leading-[0.9] tracking-[-0.06em] text-[var(--bone)] sm:text-7xl">
              No cuenta clicks. Cuenta cuerpo.
            </h2>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 lg:grid-cols-3">
            {STEPS.map((step) => (
              <article key={step.label} className="bg-[#160e0a] p-7 sm:p-9">
                <p className="font-mono text-sm text-[var(--ember)]">{step.label}</p>
                <h3 className="mt-8 text-3xl font-black tracking-[-0.04em] text-[var(--bone)]">
                  {step.title}
                </h3>
                <p className="mt-4 text-lg leading-relaxed text-white/60">{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="jugar" className="px-5 pb-16 pt-8 sm:px-8 sm:pb-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col justify-between gap-6 border-y border-white/10 py-7 lg:flex-row lg:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.28em] text-[var(--ember)]">
                La arena
              </p>
              <h2 className="mt-3 text-5xl font-black leading-[0.9] tracking-[-0.06em] text-[var(--bone)] sm:text-7xl">
                Ahora te toca.
              </h2>
            </div>
            <p className="max-w-xl text-lg leading-relaxed text-white/60">
              Ponte de cuerpo entero, deja hombros y caderas a la vista, y mueve la
              zambomba sin parar. El reloj arranca con tu primer zambombazo validado.
            </p>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.8fr)]">
            <ZambombaGame onSubmitted={() => setRefreshKey((k) => k + 1)} />
            <Leaderboard refreshKey={refreshKey} />
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-white/40 sm:px-8">
        Hecho con MoveNet, TensorFlow.js y respeto absoluto por el noble arte de darle al palo.
      </footer>
    </main>
  );
}
