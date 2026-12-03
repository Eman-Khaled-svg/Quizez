// ستايل الموقع كله في مكان واحد: غيّري هنا والموقع كله يتغير
export const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#ff9f1c]";

export const card =
  "rounded-xl bg-white p-5 text-[#1f1147] shadow-[0_4px_0_rgba(0,0,0,0.25)]";

export const input = `h-12 w-full rounded-lg border-2 border-[#1f1147]/20 bg-white px-4 font-semibold text-[#1f1147] outline-none transition placeholder:font-normal placeholder:text-[#1f1147]/40 focus:border-[#46178f] focus:ring-4 focus:ring-[#46178f]/20`;

export const btn = `inline-flex h-12 items-center justify-center rounded-lg bg-[#333333] px-6 text-lg font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.4)] transition active:translate-y-1 active:shadow-none disabled:opacity-60 ${focusRing}`;

export const btnGhost = `inline-flex h-11 items-center justify-center rounded-lg bg-white px-5 font-extrabold text-[#46178f] shadow-[0_4px_0_rgba(0,0,0,0.25)] transition active:translate-y-1 active:shadow-none ${focusRing}`;

export const btnSm = `h-9 rounded-lg bg-[#f2f2f2] px-3 text-sm font-extrabold text-[#1f1147] transition hover:bg-[#e6e6e6] disabled:opacity-50 ${focusRing}`;

// الأربع ألوان والأشكال بتاعة الاختيارات
export const TILES = [
  { hex: "#e21b3c", bg: "bg-[#e21b3c]", edge: "shadow-[0_5px_0_#a8132b]", fg: "text-white", shape: "triangle" },
  { hex: "#1368ce", bg: "bg-[#1368ce]", edge: "shadow-[0_5px_0_#0d4f9e]", fg: "text-white", shape: "diamond" },
  { hex: "#d89e00", bg: "bg-[#d89e00]", edge: "shadow-[0_5px_0_#9c7300]", fg: "text-[#2b1d00]", shape: "circle" },
  { hex: "#26890c", bg: "bg-[#26890c]", edge: "shadow-[0_5px_0_#1a6008]", fg: "text-white", shape: "square" },
];