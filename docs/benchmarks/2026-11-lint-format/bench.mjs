// Usage: node bench.mjs <corpus dir> <out.json> [warmup] [runs] [slowRuns]
// Times each command with wall-clock time; reads peak memory from /usr/bin/time -l.
// Format cases run with --write and reset the corpus (git checkout) before every run, untimed.
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const [dir, out, warmup = "1", runs = "5", slowRuns = runs] = process.argv.slice(2);
const bin = (name) => join(dir, "node_modules/.bin", name);
const glob = '"src/**/*.{ts,tsx}"';

const cases = [
  { task: "format", tool: "Prettier", cmd: `${bin("prettier")} --write ${glob}`, slow: true },
  { task: "format", tool: "Prettier (experimental CLI)", cmd: `${bin("prettier")} --experimental-cli --write ${glob}`, slow: true },
  { task: "format", tool: "Biome", cmd: `${bin("biome")} format --write src` },
  { task: "format", tool: "Oxfmt", cmd: `${bin("oxfmt")} --write src` },
  { task: "lint", tool: "ESLint", cmd: `${bin("eslint")} src`, slow: true },
  { task: "lint", tool: "ESLint (--concurrency=auto)", cmd: `${bin("eslint")} --concurrency=auto src`, slow: true },
  { task: "lint", tool: "Biome", cmd: `${bin("biome")} lint src` },
  { task: "lint", tool: "Oxlint", cmd: `${bin("oxlint")} src` },
];

const reset = () => execFileSync("git", ["-C", dir, "checkout", "-q", "--", "src"]);
mkdirSync(join(dir, "..", "logs"), { recursive: true });

function runOnce(c, log) {
  if (c.task === "format") reset();
  const start = process.hrtime.bigint();
  const r = spawnSync("/usr/bin/time", ["-l", "sh", "-c", log ? `${c.cmd} > '${log}' 2>&1` : `${c.cmd} > /dev/null 2>&1`], { cwd: dir, encoding: "utf8" });
  const seconds = Number(process.hrtime.bigint() - start) / 1e9;
  const rss = Number(/(\d+)\s+maximum resident set size/.exec(r.stderr)?.[1] ?? NaN);
  return { seconds, rssMB: rss / 1024 / 1024, exit: r.status };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const results = [];
// ONLY=Biome re-runs just the cases of one tool.
for (const c of cases.filter((c) => !process.env.ONLY || c.tool === process.env.ONLY)) {
  const n = Number(c.slow ? slowRuns : runs);
  // Warmup runs keep their output, to check what each tool reported.
  const log = join(dir, "..", "logs", `${dir.split("/").pop()}-${c.task}-${c.tool.replace(/\W+/g, "-")}.log`);
  for (let i = 0; i < Number(warmup); i++) runOnce(c, log);
  const samples = Array.from({ length: n }, () => runOnce(c));
  const t = samples.map((s) => s.seconds);
  const mean = t.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(t.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const row = { ...c, runs: n, median: median(t), mean, sd, min: Math.min(...t), max: Math.max(...t), peakMB: Math.max(...samples.map((s) => s.rssMB)), exits: [...new Set(samples.map((s) => s.exit))] };
  results.push(row);
  console.log(`${c.task.padEnd(6)} ${c.tool.padEnd(30)} median ${row.median.toFixed(3)}s ±${sd.toFixed(3)}  peak ${row.peakMB.toFixed(0)} MB  exit ${row.exits}`);
}
if (results.some((r) => r.task === "format")) reset();
writeFileSync(out, JSON.stringify({ dir, date: new Date().toISOString(), results }, null, 2));
