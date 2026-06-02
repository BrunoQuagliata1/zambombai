// Shim para @mediapipe/pose.
// pose-detection importa este módulo de forma estática (para el runtime MediaPipe de
// BlazePose), pero nosotros SOLO usamos MoveNet, así que nunca se ejecuta nada de aquí.
// Turbopack exige que los exports nombrados existan; con esto los satisfacemos.
export class Pose {}
export const POSE_CONNECTIONS: unknown[] = [];
export const POSE_LANDMARKS: Record<string, number> = {};
export const VERSION = "shim";
const _default = { Pose, POSE_CONNECTIONS, POSE_LANDMARKS, VERSION };
export default _default;
