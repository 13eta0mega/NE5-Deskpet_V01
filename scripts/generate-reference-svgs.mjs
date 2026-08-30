import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const outDir = resolve(root, "references");
const BODY = "M95 62 C77 65 64 78 58 98 C51 120 53 151 63 177 C71 198 91 208 120 208 C149 208 169 198 177 177 C187 151 189 120 182 98 C176 78 163 65 145 62 C137 60 129 59 120 59 C111 59 103 60 95 62 Z";

const coats = [
  { id: "greeny", name: "초록냥", base: "#a8ff2f", shade: "#93e91f", soft: "#ceff78", hand: "#d8ff86", ear: "#ff5e70", face: "#17181b", accent: "#ff8f79", dark: "#252620", orange: "#dc8b3e" },
  { id: "cheese", name: "치즈냥", base: "#f4c66a", shade: "#d89732", soft: "#ffe2a5", hand: "#ffe2a5", ear: "#e98e91", face: "#2a2118", accent: "#493421", dark: "#5b3a20", orange: "#d98d37" },
  { id: "calico", name: "삼색냥", base: "#fbf4e7", shade: "#d8ccba", soft: "#ffffff", hand: "#d8ccba", ear: "#e89a9e", face: "#29231f", accent: "#6b5547", dark: "#2c2925", orange: "#d9893f" },
  { id: "black", name: "검은냥", base: "#292a25", shade: "#10110e", soft: "#3d3f37", hand: "#3d3f37", ear: "#c98993", face: "#f4d467", accent: "#9b998c", dark: "#11120f", orange: "#b18455" },
];

function pattern(coat) {
  if (coat.id === "cheese") {
    return `<g fill="none" stroke="${coat.shade}" stroke-width="4" stroke-linecap="round" opacity=".46"><path d="M104 64 Q109 73 107 82 M120 61 Q120 72 120 81 M136 64 Q131 73 133 82"/><path d="M58 108 Q70 112 81 121 M56 128 Q69 130 79 138 M58 148 Q69 150 77 157"/><path d="M182 108 Q170 112 159 121 M184 128 Q171 130 161 138 M182 148 Q171 150 163 157"/></g>`;
  }
  if (coat.id === "calico") {
    return `<g><path d="M53 91 C66 64 91 59 109 69 C114 83 106 98 91 104 C74 110 59 104 53 91 Z" fill="${coat.dark}"/><path d="M146 63 C166 65 181 79 185 100 C174 111 159 108 151 96 C143 85 141 73 146 63 Z" fill="${coat.orange}"/><path d="M142 156 C158 143 180 149 186 166 C183 188 168 203 145 208 C133 196 132 171 142 156 Z" fill="${coat.dark}"/><path d="M57 159 C69 148 85 151 94 163 C98 180 89 196 72 201 C58 191 53 176 57 159 Z" fill="${coat.orange}"/></g>`;
  }
  return "";
}

function makeSvg(coat) {
  const clipId = `body-clip-${coat.id}`;
  const baseGradient = `base-gradient-${coat.id}`;
  const handGradient = `hand-gradient-${coat.id}`;
  const shadeGradient = `shade-gradient-${coat.id}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" role="img" aria-labelledby="title">
  <title id="title">Greus ${coat.name} cat reference</title>
  <defs><clipPath id="${clipId}"><path d="${BODY}"/></clipPath><linearGradient id="${baseGradient}" x1="120" y1="46" x2="120" y2="211" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${coat.base}"/><stop offset=".58" stop-color="${coat.base}"/><stop offset="1" stop-color="${coat.soft}"/></linearGradient><radialGradient id="${handGradient}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${coat.soft}"/><stop offset="1" stop-color="${coat.hand}"/></radialGradient><linearGradient id="${shadeGradient}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${coat.base}"/><stop offset="1" stop-color="${coat.shade}"/></linearGradient></defs>
  <ellipse cx="120" cy="222" rx="48" ry="6" fill="#000" opacity=".16"/>
  <g id="rig-root" data-rig-part="root">
    <g id="rig-tail" data-rig-part="tail" transform="translate(0 4.2)"><path d="M171 172 C186 179 202 175 211 162" fill="none" stroke="url(#${shadeGradient})" stroke-width="14" stroke-linecap="round"/></g>
      <g id="rig-leg-left" data-rig-part="leg-left"><rect x="86" y="187" width="22" height="31" rx="11" fill="url(#${shadeGradient})"/></g>
      <g id="rig-leg-right" data-rig-part="leg-right"><rect x="132" y="187" width="22" height="31" rx="11" fill="url(#${shadeGradient})"/></g>
    <g id="rig-body-ratio" data-rig-part="body-ratio" transform="matrix(1 0 0 .86 0 29.54)">
      <g id="rig-body-pose" data-rig-part="body-pose">
        <g id="rig-ear-left" data-rig-part="ear-left"><path d="M69 92 C68 76 70 52 79 40 C82 36 87 38 91 44 L111 71 C96 67 82 75 69 92 Z" fill="url(#${baseGradient})"/><path d="M77 67 C78 58 81 49 85 46 C90 50 95 57 99 66 C91 63 84 64 77 67 Z" fill="${coat.ear}"/></g>
        <g id="rig-ear-right" data-rig-part="ear-right"><path d="M129 71 L149 44 C153 38 158 36 161 40 C170 52 172 76 171 92 C158 75 144 67 129 71 Z" fill="url(#${baseGradient})"/><path d="M141 66 C145 57 150 50 155 46 C159 49 162 58 163 67 C156 64 149 63 141 66 Z" fill="${coat.ear}"/></g>
        <g id="rig-body" data-rig-part="body"><path d="${BODY}" fill="url(#${baseGradient})"/></g>
        <g id="rig-coat-pattern" data-rig-part="coat-pattern" clip-path="url(#${clipId})">${pattern(coat)}</g>
        <g id="rig-hand-left" data-rig-part="hand-left"><circle cx="56" cy="143" r="12.5" fill="url(#${handGradient})"/></g>
        <g id="rig-hand-right" data-rig-part="hand-right"><circle cx="184" cy="143" r="12.5" fill="url(#${handGradient})"/></g>
        <g id="rig-face" data-rig-part="face">
          <g transform="translate(0 -8)">
          <g id="rig-eye-left" data-rig-part="eye-left"><ellipse cx="103" cy="127" rx="4.6" ry="5.2" fill="${coat.face}"/></g>
          <g id="rig-eye-right" data-rig-part="eye-right"><ellipse cx="137" cy="127" rx="4.6" ry="5.2" fill="${coat.face}"/></g>
          <g id="rig-whiskers-left" data-rig-part="whiskers-left"><path d="M94 137 L77 133 M94 143 L76 145" fill="none" stroke="${coat.accent}" stroke-width="2.5" stroke-linecap="round" opacity=".75"/></g>
          <g id="rig-whiskers-right" data-rig-part="whiskers-right"><path d="M146 137 L163 133 M146 143 L164 145" fill="none" stroke="${coat.accent}" stroke-width="2.5" stroke-linecap="round" opacity=".75"/></g>
          <g id="rig-mouth" data-rig-part="mouth"><path d="M113 138 Q116.5 145 120 139 Q123.5 145 127 138" fill="none" stroke="${coat.face}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>
          </g>
        </g>
      </g>
    </g>
  </g>
</svg>
`;
}

await mkdir(outDir, { recursive: true });
await Promise.all(coats.map((coat, index) => writeFile(resolve(outDir, `${String(index + 1).padStart(2, "0")}-cat-${coat.id}.svg`), makeSvg(coat))));

const cells = coats.map((coat, index) => {
  const raw = makeSvg(coat).replace(/<svg[^>]*>|<\/svg>\s*$/g, "").replace(/<title[^>]*>.*?<\/title>/g, "");
  const x = index * 280 + 10;
  return `<g transform="translate(${x} 10)"><rect width="260" height="270" rx="8" fill="#16181c" stroke="#2b2e33"/><text x="14" y="22" font-family="Consolas, monospace" font-size="10" fill="#80838a">${String(index + 1).padStart(2, "0")} · ${coat.name}</text><g transform="translate(10 20) scale(.92)">${raw}</g></g>`;
}).join("\n");

await writeFile(resolve(outDir, "contact-sheet.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1130 290"><rect width="1130" height="290" fill="#0c0d0f"/>${cells}</svg>\n`);
console.log("Generated 4 cat coat SVG references + contact-sheet.svg");
