import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as T from "three";
import type { Room } from "../model";

// Separate luminous core and translucent edges. Anchor each tongue of fire to the logs.
export function flames(small = false) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, candle: { value: small } },
    vertexShader: `varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
      uniform float time;
      uniform bool candle;
      void main(){
        float glow=0.;
        for(int i=0;i<9;i++){
          if(candle && i>0)break;
          float n=float(i),t=time*3.5+n*7.1;
          float height=(candle?.83:.51+.16*sin(n*.45))+.075*sin(t)+.07*cos(t*1.75);
          float y=v.y/height;
          float x=v.x-(candle?.5:.122+n*.094)-sin(y*3.-t)*y*(candle?.092:.038);
          float w=(candle?.265:.102)*sqrt(max(0.,1.-y))*(.72+.34*sin(4.5*y));
          float a=1.-smoothstep(0.,.95,length(vec2(abs(x)/max(.001,w),pow(abs(y-.23),1.6))));
          glow+=a*(1.-smoothstep(.55,1.,y))*smoothstep(.0,.08,v.y);
        }
        vec3 c=mix(vec3(1.,.17,.014),vec3(1.,.72,.08),smoothstep(.03,.63,glow));
        c=mix(c,vec3(1.,.97,.63),smoothstep(.55,1.13,glow));
        gl_FragColor=vec4(c,smoothstep(.01,.27,glow));
      }`,
  });
  const flame = new T.Mesh(
    new T.PlaneGeometry(small ? 0.19 : 1.49, small ? 0.214 : 0.98),
    material,
  );
  flame.position.set(0, small ? 0.477 : 0.786, small ? 0 : 0.375);
  flame.name = "flame";
  flame.raycast = () => {};
  return flame;
}

// One low-frequency clock drives all accents. Sleeping WebViews and still rooms use no clock.
export function Breeze({
  room,
  still,
  seated,
}: {
  room: Room;
  still: boolean;
  seated: boolean;
}) {
  const { scene, invalidate } = useThree();
  useEffect(() => {
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fabric: T.Object3D[] = [],
      leaves: T.Object3D[] = [],
      fires: T.ShaderMaterial[] = [];
    scene.traverse((o) => {
      if (o.name === "drape") fabric.push(o);
      if (o.name === "leaves") leaves.push(o);
      if (o.name === "flame")
        fires.push((o as T.Mesh).material as T.ShaderMaterial);
    });
    if (!leaves.length && !fires.length && !fabric.length) return;
    const draw = () => {
      if (document.hidden || document.querySelector("dialog[open]")) return;
      const t = performance.now() / 1000;
      fabric.forEach((o, i) => {
        o.position.x =
          (room.weather === "Storm" ? 0.077 : 0.036) * Math.sin(t * 1.52 + i);
        o.position.z = 0.019 * Math.sin(t * 1.21 + i);
      });
      leaves.forEach((o, i) => {
        o.rotation.z =
          0.026 * Math.sin(t * 0.94 + i) + 0.013 * Math.cos(2 * t + i);
        o.rotation.x = 0.019 * Math.sin(t * 1.23 - i);
      });
      fires.forEach((m, i) => (m.uniforms.time.value = t + i));
      invalidate();
    };
    const id = setInterval(draw, seated ? 100 : 155);
    return () => {
      clearInterval(id);
      fabric.forEach((o) => o.position.set(0, 0, 0));
      leaves.forEach((o) => o.rotation.set(0, 0, 0));
    };
  }, [room, scene, invalidate, still, seated]);
  return null;
}
