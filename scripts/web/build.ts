// Builds the headCount web app as one JS bundle + one CSS file for the 3B Web step:
//   bun scripts/web/build.ts <out-dir>
import { resolve } from "node:path";
import { mkdir, readdir } from "node:fs/promises";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const root = resolve(import.meta.dir, "../..");
const out = resolve(process.argv[2] ?? `${root}/.web-build`);
await mkdir(out, { recursive: true });
const env = (k: string, v: string) => [`process.env.${k}`, JSON.stringify(v)];

const result = await Bun.build({
  entrypoints: [`${import.meta.dir}/mount.tsx`],
  target: "browser", minify: true, format: "esm",
  define: Object.fromEntries([
    env("NODE_ENV", "production"), env("NEXT_PUBLIC_BASE_PATH", "/app"), env("NEXT_PUBLIC_HASH_ROUTER", "1"),
    env("NEXT_PUBLIC_GUEST_API", "/headcount-guest"), env("NEXT_PUBLIC_ORG_API", "/headcount-org"),
  ]),
  plugins: [{
    name: "next-shims",
    setup(b) {
      b.onResolve({ filter: /^next\/link$/ }, () => ({ path: `${import.meta.dir}/shims/link.tsx` }));
      b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: `${import.meta.dir}/shims/navigation.ts` }));
    },
  }],
});
if (!result.success) { for (const m of result.logs) console.error(m); process.exit(1); }

// Theme art is embedded (the 3B page can't serve files).
const art: Record<string, string> = {};
for (const f of (await readdir(`${root}/public/art`)).filter((n) => n.endsWith(".svg")))
  art[`/art/${f}`] = `data:image/svg+xml;base64,${Buffer.from(await Bun.file(`${root}/public/art/${f}`).arrayBuffer()).toString("base64")}`;
const js = `globalThis.__HC_ASSETS__=${JSON.stringify(art)};\n${await result.outputs[0].text()}`;
await Bun.write(`${out}/bundle.js`, js);

const cssIn = `${root}/src/app/globals.css`;
const css = await postcss([tailwind({ base: root })]).process(await Bun.file(cssIn).text(), { from: cssIn });
await Bun.write(`${out}/app.css`, css.css);
console.log(`web bundle: ${(js.length / 1024).toFixed(0)} KB js, ${(css.css.length / 1024).toFixed(0)} KB css → ${out}`);
