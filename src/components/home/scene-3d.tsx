"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { AREAS, type AreaKey } from "./areas";

type Props = {
  progress: Record<AreaKey, number>;
  colors: Record<AreaKey, string>;
  focused: number | null;
  animate: boolean;
};

// Cuadrantes: (columna, fila). Se colocan según el tamaño visible del lienzo.
const CELLS: [number, number][] = [
  [-1, 1],
  [1, 1],
  [-1, -1],
  [1, -1],
];

function Geometry({ shape }: { shape: string }) {
  switch (shape) {
    case "icosahedron":
      return <icosahedronGeometry args={[0.62, 0]} />;
    case "box":
      return <boxGeometry args={[0.85, 0.85, 0.85]} />;
    case "sphere":
      return <sphereGeometry args={[0.58, 48, 48]} />;
    default:
      return <torusGeometry args={[0.46, 0.17, 24, 72]} />;
  }
}

function Shape({
  index,
  shape,
  href,
  color,
  progress,
  focused,
  animate,
}: {
  index: number;
  shape: string;
  href: string;
  color: string;
  progress: number;
  focused: boolean;
  animate: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const router = useRouter();
  const speed = 0.18 + index * 0.03;
  const viewport = useThree((st) => st.viewport);
  // Centro de su cuadrante, algo elevado para dejar sitio a la etiqueta
  const home: [number, number] = [
    CELLS[index][0] * (viewport.width / 4),
    CELLS[index][1] * (viewport.height / 4) + viewport.height * 0.045,
  ];
  const size = Math.min(viewport.width, viewport.height) / 4.6;

  useFrame((state, delta) => {
    const m = ref.current;
    if (!m) return;
    if (animate) {
      m.rotation.x += delta * speed * 0.6;
      m.rotation.y += delta * speed;
    }
    // Reacciona al puntero/dedo: se inclina suavemente hacia él
    const px = state.pointer.x * 0.35;
    const py = state.pointer.y * 0.35;
    m.position.x = THREE.MathUtils.lerp(m.position.x, home[0] + px * 0.15, 0.08);
    m.position.y = THREE.MathUtils.lerp(m.position.y, home[1] + py * 0.15, 0.08);
    const target = (hovered || focused ? 1.14 : 1) * size;
    m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, target, 0.15));
  });

  // Brillo según el progreso semanal (0..1)
  const emissive = 0.04 + progress * 0.85;

  return (
    <mesh
      ref={ref}
      position={[home[0], home[1], 0]}
      scale={size}
      onClick={(e) => {
        e.stopPropagation();
        router.push(href);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
    >
      <Geometry shape={shape} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={emissive}
        roughness={0.45}
        metalness={0.15}
        flatShading={shape === "icosahedron"}
      />
    </mesh>
  );
}

export default function Scene3D({ progress, colors, focused, animate }: Props) {
  const shapes = useMemo(() => AREAS.map((a, i) => ({ ...a, index: i })), []);
  return (
    <Canvas
      camera={{ position: [0, 0, 5.4], fov: 45 }}
      dpr={[1, 2]}
      frameloop={animate ? "always" : "demand"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      <directionalLight position={[-4, -2, 2]} intensity={0.35} />
      {shapes.map((s) => (
        <Shape
          key={s.key}
          index={s.index}
          shape={s.shape}
          href={s.href}
          color={colors[s.key]}
          progress={progress[s.key]}
          focused={focused === s.index}
          animate={animate}
        />
      ))}
    </Canvas>
  );
}
