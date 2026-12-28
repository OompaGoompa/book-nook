import { Vector2 } from "three";

// Local points use +y up, relative to the middle of the viewing area.
// Keep the world point under the original midpoint under the new one.
export function anchoredPan(
  offset: Vector2,
  oldScale: number,
  newScale: number,
  from: Vector2,
  to: Vector2,
) {
  return offset
    .clone()
    .add(from)
    .multiplyScalar(newScale / oldScale)
    .sub(to);
}
