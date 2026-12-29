// Run with node scripts-catalog.mjs after changing models. No renderer runs on the user's device.
import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

async function render() {
  const T = await import("three");
  const { model, registry } = await import("/src/scene/models.ts");
  const { piece } = await import("/src/sample.ts");
  const { clean } = await import("/src/scene/shapes.ts");
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(320, 240);
  const scene = new T.Scene();
  const light = new T.DirectionalLight(0xfff4e9, 2.45);
  light.position.set(-3, 7, 4);
  scene.add(light, new T.HemisphereLight(0xfffaff, 0xffe5d2, 1.95));
  const camera = new T.OrthographicCamera(-4 / 3, 4 / 3, 1, -1, 0.01, 100);
  const covers = {};
  for (const [kind, item] of Object.entries(registry)) {
    if (item.category === "Pets") continue;
    const obj = model(piece(kind, 0, 0, item.color));
    scene.add(obj);
    const bounds = new T.Box3().setFromObject(obj);
    const target = bounds.getCenter(new T.Vector3());
    camera.position
      .copy(target)
      .add(
        new T.Vector3(
          item.wall ? 3 : 10,
          kind === "player" || kind === "rug" ? 22 : item.wall ? 2 : 10,
          25,
        ),
      );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    // Fit the opaque pixels rather than the geometry of the soft floor shadow.
    camera.zoom = 1 / bounds.getSize(new T.Vector3()).length();
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const temp = document.createElement("canvas");
    temp.width = 320;
    temp.height = 240;
    const ctx = temp.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(renderer.domElement, 0, 0);
    const pixels = ctx.getImageData(0, 0, 320, 240).data;
    let x1 = 320,
      x2 = 0,
      y1 = 240,
      y2 = 0;
    for (let i = 0; i < 320 * 240; i++)
      if (pixels[i * 4 + 3] > 135) {
        const x = i % 320,
          y = Math.floor(i / 320);
        x1 = Math.min(x1, x);
        x2 = Math.max(x2, x);
        y1 = Math.min(y1, y);
        y2 = Math.max(y2, y);
      }
    if (x1 > x2) throw Error("No preview for " + kind);
    camera.translateX(((x1 + x2 + 1) / 2 - 160) / 120 / camera.zoom);
    camera.translateY((120 - (y1 + y2 + 1) / 2) / 120 / camera.zoom);
    camera.zoom *= Math.min(294 / (x2 - x1 + 1), 215 / (y2 - y1 + 1));
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    covers[kind] = renderer.domElement.toDataURL("image/webp", 0.92);
    scene.remove(obj);
    clean(obj);
  }
  renderer.dispose();
  return covers;
}

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { host: "127.0.0.1", port: 0, open: false },
  plugins: [
    {
      name: "catalog-preview",
      resolveId(id) {
        if (id === "/render-catalog.js") return id;
      },
      load(id) {
        if (id === "/render-catalog.js")
          return "export default " + render.toString();
      },
    },
  ],
});
await server.listen();
try {
  const browser = await chromium.launch({
    channel: process.env.EDGE ? "msedge" : undefined,
    args: ["--mute-audio", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage();
    await page.route("**/blank.html", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto(server.resolvedUrls.local[0] + "blank.html");
    const cards = await page.evaluate(async () =>
      (await import("/render-catalog.js")).default(),
    );
    writeFileSync(
      "src/ui/preview-images.json",
      JSON.stringify(cards, null, 2) + "\n",
    );
    console.log(Object.keys(cards).length, "previews rendered");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
