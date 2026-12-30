import {
  Vector2,
  type OrthographicCamera,
  type Scene,
  type WebGLRenderer,
} from "three";

// Budget multisampled buffers separately from the still image. A 3x phone can
// use every display pixel without asking a tablet to allocate a 12 MP buffer.
export function pixelRatio(
  width: number,
  height: number,
  scale: number,
  touch: boolean,
) {
  // Preserve all three physical pixels per point on the largest portrait
  // phones. Wide tablets stay on the lower memory budget.
  const phone = touch && Math.min(width, height) <= 480;
  const pixels = touch ? (phone ? 3_900_000 : 3_400_000) : 3840 * 2160;
  return Math.min(
    Math.max(1.5, scale),
    3,
    Math.sqrt(pixels / (width * height)),
    4096 / Math.max(width, height),
  );
}

export function photoSize(portrait: boolean, low: boolean) {
  const long = low ? 1920 : 3840,
    short = low ? 1080 : 2160;
  return portrait ? [short, long] : [long, short];
}

// Render eight sub-frusta of one frozen frame, keeping the multisampled
// framebuffer small. The live camera and orbit controls never move.
export function photograph(
  gl: WebGLRenderer,
  scene: Scene,
  camera: OrthographicCamera,
  light: string,
  low: boolean,
) {
  const width = camera.right - camera.left;
  const height = camera.top - camera.bottom;
  const [w, h] = photoSize(height > width, low);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx || gl.getContext().isContextLost()) throw Error("No drawing buffer");
  const colors =
    light === "Night"
      ? ["#806578", "#343850", "#171e30"]
      : light === "Evening"
        ? ["#ffdfac", "#ca805e", "#89454a"]
        : ["#fffbed", "#f5ebd8", "#d9c6af"];
  const radius = Math.hypot(w, h) * 0.56;
  const sky = ctx.createRadialGradient(
    w / 2,
    h * 0.46,
    0,
    w / 2,
    h * 0.46,
    radius,
  );
  colors.forEach((color, i) => sky.addColorStop(i * 0.5, color));
  const shot = camera.clone();
  // Keep the short axis of a phone view. Expand landscape to fit the room.
  const frame = height > width ? width : Math.max(width, (height * w) / h);
  shot.left = -frame / 2;
  shot.right = frame / 2;
  shot.top = (frame * h) / w / 2;
  shot.bottom = -shot.top;
  const tw = w > h ? w / 4 : w / 2,
    th = h > w ? h / 4 : h / 2;
  const ratio = gl.getPixelRatio(),
    auto = gl.shadowMap.autoUpdate;
  const original = gl.getSize(new Vector2());
  try {
    gl.setDrawingBufferSize(tw, th, 1);
    gl.shadowMap.needsUpdate = true;
    gl.shadowMap.autoUpdate = false;
    for (let y = 0; y < h; y += th)
      for (let x = 0; x < w; x += tw) {
        shot.setViewOffset(w, h, x, y, tw, th);
        gl.render(scene, shot);
        ctx.drawImage(gl.domElement, x, y);
      }
    if (gl.getContext().isContextLost()) throw Error("Graphics unavailable");
    // A single shadow around the whole model avoids seams between tiles.
    const mask = document.createElement("canvas");
    mask.width = w / 8;
    mask.height = h / 8;
    const brush = mask.getContext("2d");
    ctx.globalCompositeOperation = "destination-over";
    if (brush) {
      brush.drawImage(canvas, 0, 0, mask.width, mask.height);
      ctx.save();
      ctx.shadowColor = light === "Night" ? "#14091da6" : "#5f32144d";
      ctx.shadowOffsetY = h * 0.032;
      ctx.shadowBlur = Math.min(w, h) * 0.052;
      ctx.drawImage(mask, 0, 0, w, h);
      ctx.restore();
      mask.width = mask.height = 1;
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const png = canvas.toDataURL("image/png");
    if (!png.startsWith("data:image/png;")) throw Error("Image unavailable");
    return png;
  } finally {
    canvas.width = canvas.height = 1;
    gl.shadowMap.autoUpdate = auto;
    gl.setDrawingBufferSize(original.x, original.y, ratio);
    gl.render(scene, camera);
  }
}
