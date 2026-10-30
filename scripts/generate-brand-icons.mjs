import fs from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#1C693C"/>
  <g transform="translate(131, 56) scale(2.5)">
    <!-- Inner milk liquid fill (flush with bottle contour, no gap) -->
    <path
      d="M 18 70 C 28 65, 38 75, 50 71 C 62 67, 72 74, 82 70 L 82 142 C 82 151, 75 157, 66 157 L 34 157 C 25 157, 18 151, 18 142 Z"
      fill="#FFFFFF"
    />
    <!-- Outer glass bottle contour (straight neck, uniform diameter at top) -->
    <path
      d="M 36 16 L 36 36 C 36 52, 18 56, 18 70 L 18 142 C 18 151, 25 157, 34 157 L 66 157 C 75 157, 82 151, 82 142 L 82 70 C 82 56, 64 52, 64 36 L 64 16"
      fill="none"
      stroke="#FFFFFF"
      stroke-width="5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <!-- Cap -->
    <path
      d="M 32 17 L 32 10 C 32 7, 35 5, 40 5 L 60 5 C 65 5, 68 7, 68 10 L 68 17 Z"
      fill="#FFFFFF"
    />
  </g>
</svg>`;

function renderPng(svg, size) {
  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: size } });
  return resvg.render().asPng();
}

function createIco(pngSizes) {
  const pngs = pngSizes.map((s) => ({ size: s, buffer: renderPng(SVG_CONTENT, s) }));
  const count = pngs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  let offset = 6 + count * 16;
  const entries = [];
  for (const item of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 0);
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(item.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += item.buffer.length;
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.buffer)]);
}

// 1. Write SVG
fs.writeFileSync("public/icons/icon.svg", SVG_CONTENT, "utf8");
console.log("Updated public/icons/icon.svg");

// 2. Render PNGs
const png512 = renderPng(SVG_CONTENT, 512);
fs.writeFileSync("public/icons/icon-512x512.png", png512);
console.log("Updated public/icons/icon-512x512.png");

const png192 = renderPng(SVG_CONTENT, 192);
fs.writeFileSync("public/icons/icon-192x192.png", png192);
console.log("Updated public/icons/icon-192x192.png");

const png180 = renderPng(SVG_CONTENT, 180);
fs.writeFileSync("public/icons/apple-touch-icon.png", png180);
console.log("Updated public/icons/apple-touch-icon.png");

const png32 = renderPng(SVG_CONTENT, 32);
fs.writeFileSync("public/icons/favicon-32x32.png", png32);
console.log("Updated public/icons/favicon-32x32.png");

// 3. Write ICO files
const ico = createIco([16, 32, 48]);
fs.writeFileSync("public/favicon.ico", ico);
console.log("Updated public/favicon.ico");

fs.writeFileSync("src/app/favicon.ico", ico);
console.log("Updated src/app/favicon.ico");

console.log("All logo icons and images updated successfully and consistently!");
