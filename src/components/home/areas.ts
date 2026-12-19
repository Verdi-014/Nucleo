export const AREAS = [
  { key: "estudios", href: "/estudios", shape: "icosahedron", cssVar: "--area-estudios" },
  { key: "organizacion", href: "/organizacion", shape: "box", cssVar: "--area-organizacion" },
  { key: "bienestar", href: "/bienestar", shape: "sphere", cssVar: "--area-bienestar" },
  { key: "perfil", href: "/perfil", shape: "torus", cssVar: "--area-perfil" },
] as const;

export type AreaKey = (typeof AREAS)[number]["key"];
