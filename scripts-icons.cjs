const { chromium } = require("@playwright/test");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.EDGE ? "msedge" : undefined,
    args: ["--mute-audio"],
  });
  try {
    const page = await browser.newPage();
    const source = fs.readFileSync("public/mark.svg", "utf8");
    for (const size of [192, 512, 1024, 2048]) {
      const base64 = await page.evaluate(
        async ({ source, size }) => {
          const img = new Image();
          img.src = "data:image/svg+xml," + encodeURIComponent(source);
          await img.decode();
          const c = document.createElement("canvas");
          c.width = c.height = size;
          const ctx = c.getContext("2d", { alpha: false });
          ctx.drawImage(img, 0, 0, size, size);
          return c.toDataURL().split(",")[1];
        },
        { source, size },
      );
      fs.writeFileSync(
        "public/icon" + size + ".png",
        Buffer.from(base64, "base64"),
      );
    }
  } finally {
    await browser.close();
  }
})();
