"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PoseCounter, type Pose } from "@/lib/poseCounter";
import { submitScore } from "@/lib/leaderboard";

type Phase = "idle" | "loading" | "ready" | "countdown" | "playing" | "over";

const IDLE_LIMIT_MS = 2000; // si paras más de 2s, game over
const PARO = ["¿Ya está? 🥱", "Flojito flojito.", "Eso no es aguante.", "El palo se queda solo."];

function tier(seconds: number): string {
  if (seconds >= 60) return "🏆 MÁQUINA. Esto es nivel profesional del palo.";
  if (seconds >= 30) return "🔥 Menudo fondo de armario tienes.";
  if (seconds >= 15) return "💪 Vas servido, pero hay quien aguanta más.";
  if (seconds >= 7) return "😅 Normalito. La zambomba esperaba más.";
  return PARO[Math.floor(seconds) % PARO.length];
}

export default function ZambombaGame({ onSubmitted }: { onSubmitted: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const detectorRef = useRef<{ estimatePoses: (v: HTMLVideoElement) => Promise<Pose[]> } | null>(null);
  const counterRef = useRef<PoseCounter | null>(null);
  const lastRepTimeRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const tfRef = useRef<typeof import("@tensorflow/tfjs") | null>(null);
  const lastDetectRef = useRef<number>(0);
  const lastPoseRef = useRef<Pose | null>(null);
  const detectErrRef = useRef<string | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [reps, setReps] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [armed, setArmed] = useState(false); // se ha hecho la primera rep
  const [dbg, setDbg] = useState<{ sees: boolean; value: number; range: number; phase: string; active: string | null; tensors: number; err: string | null } | null>(null);
  const [debug, setDebug] = useState(false);

  const phaseRef = useRef<Phase>("idle");
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Carga del modelo MoveNet + cámara
  const start = useCallback(async () => {
    setError(null);
    setPhase("loading");
    try {
      const tf = await import("@tensorflow/tfjs");
      await import("@tensorflow/tfjs-backend-webgl");
      await tf.setBackend("webgl");
      await tf.ready();
      tfRef.current = tf;
      const posedetection = await import("@tensorflow-models/pose-detection");
      detectorRef.current = await posedetection.createDetector(
        posedetection.SupportedModels.MoveNet,
        { modelType: posedetection.movenet.modelType.SINGLEPOSE_LIGHTNING }
      );

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setPhase("ready");
    } catch (e) {
      console.error(e);
      setError("No he podido encender la cámara o cargar el modelo. Dale permiso a la cámara y reinténtalo.");
      setPhase("idle");
    }
  }, []);

  const beginCountdown = useCallback(() => {
    counterRef.current = new PoseCounter();
    setReps(0);
    setElapsed(0);
    setArmed(false);
    setCountdown(3);
    setPhase("countdown");
  }, []);

  // Cuenta atrás 3..2..1
  useEffect(() => {
    if (phase !== "countdown") return;
    const t = setTimeout(() => {
      if (countdown <= 1) {
        startTimeRef.current = 0;
        lastRepTimeRef.current = 0;
        setPhase("playing");
        return;
      }
      setCountdown((c) => c - 1);
    }, 700);
    return () => clearTimeout(t);
  }, [phase, countdown]);

  const endGame = useCallback(async () => {
    setPhase("over");
  }, []);

  // Bucle de detección
  useEffect(() => {
    if (phase !== "ready" && phase !== "countdown" && phase !== "playing") return;
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    let stop = false;
    const DETECT_INTERVAL = 1000 / 30; // ~30 fps: suficiente y evita freír la GPU en pantallas de 120 Hz

    const loop = async () => {
      if (stop || !detectorRef.current) return;
      const now = performance.now();
      const due = now - lastDetectRef.current >= DETECT_INTERVAL;

      if (due) {
        lastDetectRef.current = now;
        try {
          const poses = await detectorRef.current.estimatePoses(video);
          lastPoseRef.current = poses[0] ?? null;
          detectErrRef.current = null;
        } catch (e) {
          // NO lo escondemos: si el modelo cae, queremos verlo.
          detectErrRef.current = e instanceof Error ? e.message : String(e);
          console.error("[zambometro] estimatePoses falló:", e);
        }
      }

      // dibujar (cada frame, aunque la detección vaya a 30 fps)
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      ctx.save();
      ctx.scale(-1, 1); // espejo
      ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
      ctx.restore();

      const pose = lastPoseRef.current;
      if (pose) drawSkeleton(ctx, pose, canvas.width);

      if (phaseRef.current === "playing" && counterRef.current && due) {
        const c = counterRef.current;
        const didRep = pose ? c.update(pose) : false;
        const tensors = tfRef.current?.memory().numTensors ?? 0;
        setDbg({ sees: !!pose && c.seesWrist, value: c.value, range: c.range, phase: c.phase, active: c.active, tensors, err: detectErrRef.current });
        if (didRep) {
          lastRepTimeRef.current = now;
          if (startTimeRef.current === 0) {
            startTimeRef.current = now; // el reloj arranca con la primera subida-bajada
            setArmed(true);
          }
          setReps(c.reps);
        }
        if (startTimeRef.current > 0) {
          setElapsed((now - startTimeRef.current) / 1000);
          if (now - lastRepTimeRef.current > IDLE_LIMIT_MS) {
            stop = true;
            endGame();
            return;
          }
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      stop = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [phase, endGame]);

  // Limpieza de la cámara al desmontar
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      const s = video?.srcObject as MediaStream | undefined;
      s?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleSubmit = async () => {
    const clean = name.trim().slice(0, 24) || "Anónimo paquete";
    setSaving(true);
    try {
      await submitScore({ name: clean, seconds: Math.round(elapsed * 10) / 10, reps });
      onSubmitted();
      setPhase("ready");
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar la marca.");
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    const text = `He aguantado ${elapsed.toFixed(1)}s dándole al palo en el ZAMBÓMETRO (${reps} subidas y bajadas). ¿Aguantas más?`;
    try {
      if (navigator.share) await navigator.share({ title: "ZAMBÓMETRO", text });
      else {
        await navigator.clipboard.writeText(text);
        alert("Copiado al portapapeles 📋");
      }
    } catch {
      /* cancelado */
    }
  };

  return (
    <div className="w-full">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-white/10 bg-black shadow-[0_34px_100px_rgba(0,0,0,0.5)]">
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_42%,rgba(0,0,0,0.55)),linear-gradient(180deg,rgba(0,0,0,0.08),rgba(0,0,0,0.28))]" />

        {/* HUD */}
        {(phase === "playing" || phase === "over") && (
          <div className="absolute left-0 right-0 top-0 flex items-start justify-between p-4">
            <div className="rounded-2xl border border-white/10 bg-black/55 px-4 py-3 backdrop-blur-md">
              <div className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ember)]">
                Aguante
              </div>
              <div className="font-mono text-3xl font-black text-[var(--bone)] tabular-nums">
                {elapsed.toFixed(1)}<span className="text-lg">s</span>
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/55 px-4 py-3 text-right backdrop-blur-md">
              <div className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ember)]">
                Zambombazos
              </div>
              <div className="font-mono text-3xl font-black text-[var(--bone)] tabular-nums">
                {reps}
              </div>
            </div>
          </div>
        )}

        {phase === "playing" && !armed && (
          <div className="absolute inset-x-0 bottom-6 text-center">
            <span className="inline-flex rounded-full bg-[var(--ember)] px-4 py-2 text-sm font-black text-[var(--ink)] shadow-[0_18px_40px_rgba(246,162,26,0.28)] animate-pulse">
              Primer zambombazo para arrancar el reloj
            </span>
          </div>
        )}

        {/* Panel de debug en vivo */}
        {debug && phase === "playing" && dbg && (
          <div className="absolute bottom-3 left-3 rounded-xl bg-black/75 px-3 py-2 font-mono text-[11px] leading-tight text-white backdrop-blur">
            <div className={dbg.sees ? "text-green-400" : "text-red-400"}>
              {dbg.sees ? `muñeca ✓ (${dbg.active})` : "NO veo muñeca/hombros"}
            </div>
            <div>valor: {dbg.value.toFixed(2)}</div>
            <div className={dbg.range >= 0.14 ? "text-green-400" : "text-amber-400"}>
              amplitud: {dbg.range.toFixed(2)} {dbg.range >= 0.14 ? "(cuenta)" : "(sube más el brazo)"}
            </div>
            <div>fase: {dbg.phase} · reps: {reps}</div>
            <div className={dbg.tensors > 2000 ? "text-red-400" : "text-white/50"}>tensores: {dbg.tensors}</div>
            {dbg.err && <div className="max-w-[200px] text-red-400">⚠ {dbg.err}</div>}
          </div>
        )}

        {phase === "countdown" && (
          <div className="absolute inset-0 grid place-items-center bg-black/55 backdrop-blur-sm">
            <div className="font-mono text-9xl font-black text-[var(--ember)] drop-shadow-lg">
              {countdown}
            </div>
          </div>
        )}

        {phase === "loading" && (
          <div className="absolute inset-0 grid place-items-center bg-black/75 text-center backdrop-blur-sm">
            <div className="max-w-xs text-lg font-bold text-[var(--bone)] animate-pulse">
              Calibrando el modelo de visión…
            </div>
          </div>
        )}

        {(phase === "idle" || phase === "ready") && (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_center,rgba(246,162,26,0.18),transparent_20rem),linear-gradient(180deg,rgba(0,0,0,0.18),rgba(0,0,0,0.72))] p-6 text-center">
            {phase === "idle" ? (
              <div>
                <p className="mb-5 max-w-md text-lg text-white/60">
                  Activa la cámara cuando estés listo. Necesitamos verte de cuerpo entero.
                </p>
                <button
                  onClick={start}
                  className="rounded-full bg-[var(--ember)] px-8 py-4 text-xl font-black text-[var(--ink)] shadow-[0_22px_60px_rgba(246,162,26,0.24)] transition hover:scale-[1.02] hover:bg-[#ffc247] active:scale-[0.98]"
                >
                  Activar cámara
                </button>
              </div>
            ) : (
              <div>
                <p className="mb-5 max-w-md text-lg text-white/60">
                  Cámara lista. Asegura amplitud: mano arriba, mano abajo, sin quedarse quieto.
                </p>
                <button
                  onClick={beginCountdown}
                  className="rounded-full bg-[var(--ember)] px-10 py-5 text-2xl font-black text-[var(--ink)] shadow-[0_22px_60px_rgba(246,162,26,0.24)] transition hover:scale-[1.02] hover:bg-[#ffc247] active:scale-[0.98]"
                >
                  Empezar reto
                </button>
              </div>
            )}
          </div>
        )}

        {phase === "over" && (
          <div className="absolute inset-0 grid place-items-center bg-black/80 p-6 text-center backdrop-blur-sm">
            <div className="w-full max-w-sm space-y-4">
              <div className="text-sm font-bold uppercase tracking-[0.28em] text-[var(--ember)]">
                Se acabó
              </div>
              <div className="font-mono text-6xl font-black text-[var(--bone)]">
                {elapsed.toFixed(1)}s
              </div>
              <div className="text-[var(--ember)]">{reps} subidas y bajadas validadas</div>
              <p className="text-lg font-bold text-white">{tier(elapsed)}</p>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tu nombre para el ranking"
                maxLength={24}
                className="w-full rounded-2xl bg-white/10 px-4 py-3 text-center text-white placeholder-white/40 outline-none ring-1 ring-white/20 transition focus:ring-[var(--ember)]"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-1 rounded-2xl bg-[var(--ember)] px-4 py-3 font-black text-[var(--ink)] transition hover:bg-[#ffc247] disabled:opacity-50"
                >
                  {saving ? "Guardando…" : "Subir al ranking"}
                </button>
                <button
                  onClick={share}
                  className="rounded-2xl bg-white/10 px-4 py-3 font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                  aria-label="Compartir resultado"
                >
                  Share
                </button>
              </div>
              <button
                onClick={beginCountdown}
                className="w-full text-sm font-bold text-white/60 underline underline-offset-4 hover:text-white"
              >
                Reintentar sin guardar
              </button>
            </div>
          </div>
        )}
      </div>

      {error && <p className="mt-3 text-center text-sm text-red-400">{error}</p>}

      <button
        onClick={() => setDebug((d) => !d)}
        className="mt-3 text-xs text-white/30 underline underline-offset-4 hover:text-white/60"
      >
        {debug ? "Ocultar diagnóstico" : "Mostrar diagnóstico"}
      </button>
    </div>
  );
}

// --- Dibujo del esqueleto (espejado) ---
const EDGES: [string, string][] = [
  ["left_shoulder", "right_shoulder"],
  ["left_shoulder", "left_elbow"],
  ["left_elbow", "left_wrist"],
  ["right_shoulder", "right_elbow"],
  ["right_elbow", "right_wrist"],
  ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"],
  ["left_hip", "right_hip"],
];

function drawSkeleton(ctx: CanvasRenderingContext2D, pose: Pose, w: number) {
  const byName: Record<string, { x: number; y: number; score?: number }> = {};
  for (const k of pose.keypoints) if (k.name) byName[k.name] = k;
  const mx = (x: number) => w - x; // espejo horizontal

  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(246,162,26,0.92)";
  for (const [a, b] of EDGES) {
    const ka = byName[a];
    const kb = byName[b];
    if (ka && kb && (ka.score ?? 0) > 0.3 && (kb.score ?? 0) > 0.3) {
      ctx.beginPath();
      ctx.moveTo(mx(ka.x), ka.y);
      ctx.lineTo(mx(kb.x), kb.y);
      ctx.stroke();
    }
  }
  for (const name of ["left_wrist", "right_wrist"]) {
    const k = byName[name];
    if (k && (k.score ?? 0) > 0.3) {
      ctx.beginPath();
      ctx.fillStyle = "#f6a21a";
      ctx.arc(mx(k.x), k.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
