import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as T from "three";

// The particles sit between the landscape and the window frame, behind the curtains.
export function Weather({
  snow,
  still,
  storm = false,
}: {
  snow: boolean;
  still: boolean;
  storm?: boolean;
}) {
  const flash = useRef<T.PointLight>(null);
  const ref = useRef<T.InstancedMesh>(null!);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const cloud = ref.current;
    const mat = new T.Matrix4();
    const draw = () => {
      if (document.hidden) return;
      const t = performance.now() / 1000;
      if (flash.current)
        flash.current.intensity =
          still || matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 0
            : 11 * Math.pow(Math.max(0, Math.cos(t * 0.52)), 38);
      for (let i = 0; i < cloud.count; i++) {
        const phase = (i * 0.61803399) % 1;
        const y =
          4.38 -
          ((i * 0.423 + t * (snow ? 0.25 : 2.7) * (0.68 + phase)) % 2.84);
        const z =
          0.19 +
          2.62 * (phase - 0.5) +
          0.108 * (snow ? Math.sin(i + t) : y - 3);
        mat.makeRotationX(snow ? 0 : 0.12);
        mat.setPosition(-3.946, y, z);
        cloud.setMatrixAt(i, mat);
      }
      cloud.instanceMatrix.needsUpdate = true;
      invalidate();
    };
    draw();
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(draw, snow ? 110 : 65);
    return () => clearInterval(interval);
  }, [snow, still, storm, invalidate]);
  return (
    <group>
      {storm && (
        <pointLight
          ref={flash}
          position={[-3.24, 3.4, 0.36]}
          intensity={0}
          distance={8}
          color="#c5deff"
        />
      )}
      <mesh
        position={[-3.953, 2.97, 0.19]}
        rotation-y={Math.PI / 2}
        raycast={() => {}}
      >
        <planeGeometry args={[2.92, 3.1]} />
        <meshBasicMaterial
          color={snow ? "#bacfea" : "#47637b"}
          transparent
          opacity={storm ? 0.58 : 0.36}
          depthWrite={false}
        />
      </mesh>
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, storm ? 166 : 88]}
        frustumCulled={false}
        raycast={() => {}}
      >
        {snow ? (
          <sphereGeometry args={[0.024, 6, 4]} />
        ) : (
          <boxGeometry args={[0.009, 0.145, 0.012]} />
        )}
        <meshBasicMaterial color={snow ? "white" : "#deefff"} />
      </instancedMesh>
    </group>
  );
}
