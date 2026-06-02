// Cuenta "subidas y bajadas" del palo a partir de los keypoints de MoveNet.
// Una subida + bajada completa = 1 rep.
//
// La señal que seguimos es la posición vertical de la muñeca, NORMALIZADA por el
// largo del torso (distancia hombros->caderas) para que dé igual lo lejos que
// estés de la cámara. Usamos un disparador Schmitt (doble umbral con histéresis)
// sobre la muñeca más "activa" para no contar el temblor de la mano quieta.

export type Keypoint = { x: number; y: number; score?: number; name?: string };
export type Pose = { keypoints: Keypoint[] };

const KP_SCORE_MIN = 0.25; // confianza mínima de un keypoint para fiarnos
const MIN_RANGE = 0.14; // amplitud mínima (en anchos de hombro) para que cuente como movimiento real
const DECAY = 0.003; // cuánto "olvida" por frame los extremos -> se adapta a la amplitud actual
const TOP_FRAC = 0.32; // umbral de "arriba"
const BOT_FRAC = 0.68; // umbral de "abajo"
const EMA_ALPHA = 0.5; // suavizado de la señal
const VAR_WINDOW = 12; // frames para medir qué muñeca se mueve más

function kp(pose: Pose, name: string): Keypoint | undefined {
  const k = pose.keypoints.find((p) => p.name === name);
  return k && (k.score ?? 0) >= KP_SCORE_MIN ? k : undefined;
}

export class PoseCounter {
  reps = 0;
  // --- estado expuesto para depurar en pantalla ---
  value = 0; // posición normalizada actual de la muñeca activa
  range = 0; // amplitud detectada (vMax - vMin)
  active: "left" | "right" | null = null;
  seesWrist = false; // ¿estamos viendo una muñeca utilizable este frame?
  phase: "up" | "down" = "down";

  private ema = 0;
  private started = false;
  private vMin = Infinity;
  private vMax = -Infinity;
  private histL: number[] = [];
  private histR: number[] = [];
  private onRep?: () => void;

  constructor(onRep?: () => void) {
    this.onRep = onRep;
  }

  reset() {
    this.reps = 0;
    this.value = 0;
    this.range = 0;
    this.seesWrist = false;
    this.active = null;
    this.ema = 0;
    this.started = false;
    this.vMin = Infinity;
    this.vMax = -Infinity;
    this.phase = "down";
    this.histL = [];
    this.histR = [];
  }

  /**
   * Posición vertical de la muñeca relativa a la línea de hombros, normalizada por el
   * ANCHO de hombros (siempre visible, aunque solo se vea el tren superior). Da igual la
   * distancia a la cámara. >0 = mano por debajo de los hombros; <0 = por encima.
   */
  private relWrist(pose: Pose, side: "left" | "right"): number | null {
    const wrist = kp(pose, `${side}_wrist`);
    const ls = kp(pose, "left_shoulder");
    const rs = kp(pose, "right_shoulder");
    if (!wrist || !ls || !rs) return null;
    const shoulderY = (ls.y + rs.y) / 2;
    const shoulderW = Math.hypot(ls.x - rs.x, ls.y - rs.y);
    if (shoulderW < 1) return null;
    return (wrist.y - shoulderY) / shoulderW;
  }

  private variance(arr: number[]): number {
    if (arr.length < 4) return 0;
    const m = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length;
  }

  /** Procesa un frame. Devuelve true si en este frame se ha completado una rep. */
  update(pose: Pose): boolean {
    const l = this.relWrist(pose, "left");
    const r = this.relWrist(pose, "right");

    if (l !== null) {
      this.histL.push(l);
      if (this.histL.length > VAR_WINDOW) this.histL.shift();
    }
    if (r !== null) {
      this.histR.push(r);
      if (this.histR.length > VAR_WINDOW) this.histR.shift();
    }

    // Elegimos la muñeca que más se mueve (más varianza vertical).
    const vl = this.variance(this.histL);
    const vr = this.variance(this.histR);
    let v: number | null = null;
    if (l !== null && (r === null || vl >= vr)) {
      v = l;
      this.active = "left";
    } else if (r !== null) {
      v = r;
      this.active = "right";
    }
    this.seesWrist = v !== null;
    if (v === null) return false;

    // Suavizado
    this.ema = this.started ? EMA_ALPHA * v + (1 - EMA_ALPHA) * this.ema : v;
    this.started = true;
    this.value = this.ema;

    // Extremos adaptativos
    this.vMin = Math.min(this.ema, this.vMin + DECAY);
    this.vMax = Math.max(this.ema, this.vMax - DECAY);
    const range = this.vMax - this.vMin;
    this.range = range;
    if (range < MIN_RANGE) return false; // todavía no hay movimiento de verdad

    const top = this.vMin + TOP_FRAC * range; // mano arriba (valor bajo)
    const bot = this.vMin + BOT_FRAC * range; // mano abajo (valor alto)

    if (this.phase === "down" && this.ema < top) {
      this.phase = "up";
    } else if (this.phase === "up" && this.ema > bot) {
      this.phase = "down";
      this.reps += 1;
      this.onRep?.();
      return true;
    }
    return false;
  }
}
