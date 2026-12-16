/**
 * Twin Peaks — Spot the Difference
 * Build entry point (zero dependencies, Node.js 22.18+).
 *
 * Run:  node main.ts
 *   or: node --experimental-strip-types main.ts   (older Node 22)
 *
 * Writes:
 *   /output/game/index.html        (the complete offline game)
 *   /output/screenshots/*.png      (pre-rendered screenshots, if present)
 *
 * The output root defaults to /output and can be overridden for local
 * testing with the OUTPUT_DIR environment variable or --output <dir>.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here: string = dirname(fileURLToPath(import.meta.url));

function outputRoot(): string {
  const args: string[] = process.argv.slice(2);
  const flagIndex: number = args.indexOf("--output");
  if (flagIndex !== -1 && args[flagIndex + 1]) return args[flagIndex + 1];
  if (process.env.OUTPUT_DIR) return process.env.OUTPUT_DIR;
  return "/output";
}

function main(): void {
  const root: string = outputRoot();
  const gameDir: string = join(root, "game");
  const shotsDir: string = join(root, "screenshots");
  mkdirSync(gameDir, { recursive: true });
  mkdirSync(shotsDir, { recursive: true });

  // --- the game: a single self-contained index.html ---
  const sourcePath: string = join(here, "index.html");
  if (!existsSync(sourcePath)) {
    throw new Error("index.html not found next to main.ts (looked in " + here + ")");
  }
  const html: string = readFileSync(sourcePath, "utf8");

  // Guard the offline rule: no external URLs, no external asset references.
  const external: string[] = html.match(/https?:\/\/|src\s*=|@import/g) || [];
  if (external.length > 0) {
    throw new Error("index.html contains external references: " + external.join(", "));
  }

  const gamePath: string = join(gameDir, "index.html");
  writeFileSync(gamePath, html, "utf8");
  console.log("wrote " + gamePath + " (" + html.length + " bytes)");

  // --- screenshots: copy any pre-rendered PNGs shipped with the repo ---
  let copied: number = 0;
  const shotsSource: string = join(here, "screenshots");
  if (existsSync(shotsSource)) {
    for (const name of readdirSync(shotsSource)) {
      if (name.toLowerCase().endsWith(".png")) {
        copyFileSync(join(shotsSource, name), join(shotsDir, name));
        console.log("wrote " + join(shotsDir, name));
        copied++;
      }
    }
  }
  const singleShot: string = join(here, "screenshot.png");
  if (existsSync(singleShot)) {
    copyFileSync(singleShot, join(shotsDir, "screenshot.png"));
    console.log("wrote " + join(shotsDir, "screenshot.png"));
    copied++;
  }
  if (copied === 0) {
    console.log("note: no pre-rendered screenshots found; screenshots dir left empty");
  }
  console.log("done: game in " + gameDir + ", " + copied + " screenshot(s) in " + shotsDir);
}

main();
