// Genera le icone provvisorie della PWA in public/icons.
// Uso: node scripts/genera-icone.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";

const TERRACOTTA = "#a3482a";
const CREMA = "#fff8ef";

// Pentola (stesso disegno della voce "Cucino" nel mockup)
const pentola = (lato) =>
  h(
    "svg",
    {
      width: lato,
      height: lato,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: CREMA,
      strokeWidth: 1.7,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
    h("path", { d: "M3 10h18" }),
    h("path", { d: "M5 10v6a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4v-6" }),
    h("path", { d: "M9 6c0-1 1-1 1-2" }),
    h("path", { d: "M14 6c0-1 1-1 1-2" }),
  );

async function icona(file, dimensione, { mascherabile = false } = {}) {
  const immagine = new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: TERRACOTTA,
          borderRadius: mascherabile ? 0 : dimensione * 0.22,
        },
      },
      // Le icone mascherabili tengono il disegno nella zona sicura centrale (80%)
      pentola(Math.round(dimensione * (mascherabile ? 0.5 : 0.62))),
    ),
    { width: dimensione, height: dimensione },
  );
  await writeFile(file, Buffer.from(await immagine.arrayBuffer()));
  console.log("creata", file);
}

await mkdir("public/icons", { recursive: true });
await icona("public/icons/icon-192.png", 192);
await icona("public/icons/icon-512.png", 512);
await icona("public/icons/maskable-512.png", 512, { mascherabile: true });
await icona("src/app/apple-icon.png", 180, { mascherabile: true });
await icona("src/app/icon.png", 64);
