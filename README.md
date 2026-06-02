# ZAMBÓMETRO 🪘

Reto viral: **¿cuánto aguantas dándole al palo de la zambomba?**

La webcam detecta tu cuerpo con un modelo de visión (**MoveNet / TensorFlow.js**, gratis y
100% en el navegador), cuenta cada **subida + bajada** del palo (= 1 rep) y cronometra tu
aguante. Como pares más de 2 segundos, _game over_. Ranking público: el que más aguanta
manda, el que menos… al muro de la vergüenza.

## Arrancar en local

```bash
npm install
npm run dev
# http://localhost:3000  (dale permiso a la cámara)
```

Funciona ya **sin configurar nada**: el ranking se guarda en `localStorage` (modo local).

## Ranking global compartido (Supabase, gratis)

1. Crea un proyecto en https://supabase.com (gratis).
2. En el **SQL Editor**, pega y ejecuta [`supabase_schema.sql`](./supabase_schema.sql).
3. En **Project Settings → API**, copia la `Project URL` y la `anon public key`.
4. Crea `.env.local` (copia de `.env.local.example`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
5. Reinicia `npm run dev`. El ranking pasa a ser global en tiempo real.

## Deploy (Vercel)

```bash
npx vercel
```
Añade las dos variables `NEXT_PUBLIC_SUPABASE_*` en el dashboard de Vercel. **HTTPS es
obligatorio para la cámara** — Vercel ya lo da.

## Cómo funciona la detección

- `src/lib/poseCounter.ts` — sigue la **muñeca más activa** (normalizada por el largo del
  torso, así da igual lo lejos que estés) y cuenta oscilaciones con un disparador Schmitt
  (doble umbral + histéresis) para ignorar el temblor.
- `src/components/ZambombaGame.tsx` — cámara, bucle de detección, HUD, cronómetro de
  aguante y pantalla de _game over_ con compartir.
- `src/lib/leaderboard.ts` — Supabase con _fallback_ a localStorage.

## Stack

Next.js 16 · React 19 · Tailwind v4 · TensorFlow.js (MoveNet) · Supabase.
