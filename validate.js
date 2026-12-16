/* Validation for Twin Peaks — run: node validate.js */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

// 1. Extract inline JS and syntax-check it
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error("FAIL: no inline <script> found"); process.exit(1); }
new Function(m[1]); // throws on syntax error
console.log("PASS  inline JS parses without syntax errors");

// 2. No external resources (the SVG XML namespace string is not a network fetch)
const scrubbed = html.split("http://www.w3.org/2000/svg").join("");
const badExternal = scrubbed.match(/https?:\/\/|src=|@import|url\(\s*['"]?http/g) || [];
let earlyFailures = 0;
if (badExternal.length === 0) {
  console.log("PASS  no external resources / CDN / network references");
} else {
  console.log("FAIL  external references found: " + badExternal.join(", "));
  earlyFailures++;
}

// 3. Load game data + builders in Node (DOM code is guarded)
const mod = { exports: {} };
new Function("module", "exports", m[1])(mod, mod.exports);
const { LEVELS, buildScene, hitTest, W, H } = mod.exports;

let failures = earlyFailures;
function check(ok, msg){ console.log((ok ? "PASS  " : "FAIL  ") + msg); if (!ok) failures++; }

check(LEVELS.length === 3, "3 levels defined");

LEVELS.forEach(function (lv, li) {
  const left = buildScene(li, "L"), right = buildScene(li, "R");
  check(lv.diffs.length === 7, `level ${li + 1} (${lv.short}): exactly 7 differences`);
  check(left !== right, `level ${li + 1}: left and right artwork differ`);
  check((left.match(/<svg/g) || []).length === 1 && left.includes('viewBox="0 0 800 600"'),
        `level ${li + 1}: single 800x600 SVG per picture`);

  const idsIn = (svg) => [...svg.matchAll(/data-diff="([^"]+)"/g)].map(x => x[1]);
  const leftIds = idsIn(left), rightIds = idsIn(right);

  lv.diffs.forEach(function (d) {
    check(d.x >= 0 && d.x <= W && d.y >= 0 && d.y <= H && d.r >= 30 && d.r <= 95,
          `level ${li + 1} diff "${d.id}": centre (${d.x},${d.y}) r=${d.r} inside canvas`);
    check(leftIds.includes(d.id),
          `level ${li + 1} diff "${d.id}": element tagged in original artwork`);
    if (d.type === "disappear") {
      check(!rightIds.includes(d.id),
            `level ${li + 1} diff "${d.id}": element absent in changed artwork (disappear)`);
    } else {
      check(rightIds.includes(d.id),
            `level ${li + 1} diff "${d.id}": element tagged in changed artwork (${d.type})`);
    }
    const hit = hitTest(li, d.x, d.y, []);
    check(hit && hit.id === d.id,
          `level ${li + 1} diff "${d.id}": click on centre hits this difference`);
    const already = hitTest(li, d.x, d.y, [d.id]);
    check(!already || already.id !== d.id,
          `level ${li + 1} diff "${d.id}": already-found difference is not re-hit`);
  });

  // no stray tagged elements that are not in the data table
  const tableIds = lv.diffs.map(d => d.id);
  const stray = [...new Set([...leftIds, ...rightIds])].filter(id => !tableIds.includes(id));
  check(stray.length === 0, `level ${li + 1}: no tagged elements outside the data table`);

  // a point far from every difference must miss
  let far = null;
  outer: for (let x = 10; x < W; x += 20) for (let y = 10; y < H; y += 20) {
    if (lv.diffs.every(d => Math.hypot(x - d.x, y - d.y) > d.r + 30)) { far = { x, y }; break outer; }
  }
  check(far && hitTest(li, far.x, far.y, []) === null,
        `level ${li + 1}: click far from all differences (${far && far.x},${far && far.y}) misses`);

  // differences should not heavily overlap each other
  let minGap = Infinity;
  for (let i = 0; i < lv.diffs.length; i++) for (let j = i + 1; j < lv.diffs.length; j++) {
    const a = lv.diffs[i], b = lv.diffs[j];
    minGap = Math.min(minGap, Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r);
  }
  check(minGap > -25, `level ${li + 1}: difference hit-areas do not heavily overlap (min gap ${minGap.toFixed(0)}px)`);
});

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
