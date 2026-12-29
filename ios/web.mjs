import { build } from 'vite'
import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import {copyFileSync,writeFileSync} from 'node:fs'

const folder = 'ios/build/Library'
await build({
  configFile: false, mode: 'ios', base: './', plugins: [react(),tailwind()],
  build:{
    outDir:folder,emptyOutDir:true,copyPublicDir:false,
    target:'safari17',modulePreload:false,cssCodeSplit:false,
    rollupOptions:{
      input:'src/main.tsx',
      output:{format:'iife',inlineDynamicImports:true,entryFileNames:'app.js',assetFileNames:'[name][extname]'}
    }
  }
})
copyFileSync('public/mark.svg',folder+'/mark.svg')
writeFileSync(folder+'/index.html',`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' file:; style-src 'self' file: 'unsafe-inline'; img-src 'self' file: blob: data: https:; connect-src https://openlibrary.org blob: data:; worker-src blob:">
<title>Books & Paws</title>
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="safe.css">
</head><body><div id="root"></div><script src="app.js"></script></body></html>`)
writeFileSync(folder+'/safe.css',`
body { background: #fffcf5; overscroll-behavior: none }
main { padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left) }
.library {padding-bottom: calc(60px + env(safe-area-inset-bottom))}
.editor {bottom:6px}.detail{bottom:0; padding-bottom:calc(18px + env(safe-area-inset-bottom))}
dialog {max-height:calc(98dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
input, textarea, select {font-size:16px}
button {touch-action:manipulation}
`)
