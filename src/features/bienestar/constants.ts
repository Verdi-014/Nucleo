export const MEALS = ["breakfast", "lunch", "dinner"] as const;
export const BREATH_PATTERN = { inhale: 4, hold: 2, exhale: 6 } as const;

/** Rutinas de pausa activa (sin material, aptas para hacer junto al escritorio). Duraciones en segundos. */
export const ROUTINES = {
  unwind: [
    { key: "neck", sec: 30 }, { key: "shoulders", sec: 30 }, { key: "wrists", sec: 30 },
    { key: "reach", sec: 30 }, { key: "twist", sec: 30 }, { key: "march", sec: 30 },
  ],
  energize: [
    { key: "march", sec: 60 }, { key: "armCircles", sec: 30 }, { key: "squats", sec: 45 },
    { key: "calves", sec: 30 }, { key: "sideBends", sec: 30 }, { key: "hips", sec: 45 },
  ],
  backEyes: [
    { key: "eyes", sec: 30 }, { key: "chinTucks", sec: 30 }, { key: "catCow", sec: 45 }, { key: "chest", sec: 45 },
    { key: "forwardFold", sec: 45 }, { key: "hipFlexor", sec: 60 }, { key: "breaths", sec: 45 },
  ],
} as const;
export type RoutineKey = keyof typeof ROUTINES;
export const routineMinutes = (k: RoutineKey) => Math.round(ROUTINES[k].reduce((s, x) => s + x.sec, 0) / 60);
