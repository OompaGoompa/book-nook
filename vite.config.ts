import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwind(),
    {
      name: "precache",
      apply: "build",
      closeBundle() {
        const files = readdirSync("dist", { recursive: true, encoding: "utf8" })
          .map((s) => s.replaceAll("\\", "/"))
          .filter((s) => s.includes(".") && s !== "sw.js");
        const hash = createHash("sha256");
        for (const s of files) hash.update(readFileSync("dist/" + s));
        writeFileSync(
          "dist/sw.js",
          readFileSync("worker.js", "utf8")
            .replace("PRECACHE", JSON.stringify(files))
            .replace(
              "BUILD_ID",
              JSON.stringify(hash.digest("hex").slice(0, 12)),
            ),
        );
      },
    },
  ],
  build: { chunkSizeWarningLimit: 1600 },
});
