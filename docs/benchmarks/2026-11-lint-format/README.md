# Formatter and linter benchmark, November 2026

Prettier, Biome and Oxfmt formatting, and ESLint, Biome and Oxlint linting, timed on the same machine on 23 November 2026, for the 2026 update of "Biome.js, the Prettier and ESLint killer?".

## Setup

**Machine**: MacBook Pro, Apple M1 Pro (10 cores: 8 performance, 2 efficiency), 32 GB RAM, macOS 27.2.1, on AC power. Node.js 23.10.0.

**Tools**: the latest release of each on 23 November 2026.

| Tool | Version |
| --- | --- |
| Prettier | 3.10.1 |
| Biome | 2.6.8 |
| Oxfmt | 0.79.0 (beta) |
| ESLint | 10.15.0, with `@eslint/js` 10.0.1, typescript-eslint 8.73.0 and TypeScript 6.0.3 |
| Oxlint | 1.95.0 |

typescript-eslint 8.73 doesn't support TypeScript 7, so ESLint parses with TypeScript 6.0.3.

**Codebases**:

- **VS Code 1.147.0**: its `src` folder, 11,896 `.ts` and `.tsx` files, 4.28 million lines.
- **walterspieler.dev**: this site's `src` folder, 161 files, 13,000 lines.

Only TypeScript files are copied, with none of VS Code's own config files, so every tool sees the same files.

**Settings**: each tool runs with its defaults, except where needed to make the runs comparable. The files are in [`configs/`](configs/).

- **Formatting**: every formatter writes Prettier's default style: 80 columns, 2 spaces, double quotes, semicolons, trailing commas. Biome needs `indentStyle: "space"`; Oxfmt needs `printWidth: 80` (its default is 100).
- **Linting**: each tool runs its own recommended set, without type-aware rules.
  - ESLint runs `js.configs.recommended` plus `tseslint.configs.recommended`: 69 rules.
  - Biome runs its `recommended` preset.
  - Oxlint runs its default `correctness` category: 96 rules apply to these files.
- **VS Code needs two Biome options**:
  - `javascript.parser.unsafeParameterDecoratorsEnabled`: without it, Biome can't parse VS Code's `@IService` parameter decorators and skips 2,983 files.
  - `files.maxSize` raised to 10 MiB: Biome skips files over 1 MiB by default, and VS Code has 5.
- **No caches**. ESLint, Prettier and the classic Prettier CLI use one thread by default. `--concurrency=auto` and the experimental Prettier CLI are each timed as a separate row. Biome and Oxc use every core by default.

**Method**: [`bench.mjs`](bench.mjs).

- It reports wall-clock time from launch to exit. Peak memory is the maximum resident set size from `/usr/bin/time -l`.
- **Runs per row**:
  - VS Code: 1 warmup and 5 timed runs (3 for Prettier and ESLint).
  - walterspieler.dev: 2 warmups and 10 timed runs.
- Formatters run with `--write`, and the corpus is reset with `git checkout` before every run; the reset isn't timed. All three formatters change the same 11,667 VS Code files.
- Every tool processed all 11,896 VS Code files, confirmed from its own summary output.

To reproduce:

```bash
./setup.sh ~/bench
```

```bash
node bench.mjs ~/bench/corpus ~/bench/results.json 1 5 3
```

## Results: VS Code (11,896 files)

Median of the timed runs; "vs baseline" compares each row with Prettier or ESLint at their defaults.

### Formatting

| Tool | Median | Std dev | vs Prettier | Peak memory |
| --- | --- | --- | --- | --- |
| Prettier | 143.04 s | ±2.44 s | 1× | 1,376 MB |
| Prettier, experimental CLI | 66.56 s | ±1.51 s | 2.1× faster | 3,519 MB |
| Biome | 3.08 s | ±0.21 s | 46× faster | 1,915 MB |
| Oxfmt | 1.34 s | ±0.11 s | 107× faster | 455 MB |

### Linting

| Tool | Median | Std dev | vs ESLint | Peak memory |
| --- | --- | --- | --- | --- |
| ESLint | 123.96 s | ±1.52 s | 1× | 2,603 MB |
| ESLint, `--concurrency=auto` | 39.54 s | ±1.52 s | 3.1× faster | 6,445 MB |
| Biome | 5.70 s | ±0.18 s | 22× faster | 3,312 MB |
| Oxlint | 0.54 s | ±0.04 s | 230× faster | 339 MB |

## Results: walterspieler.dev (161 files)

### Formatting

| Tool | Median | Std dev | vs Prettier | Peak memory |
| --- | --- | --- | --- | --- |
| Prettier | 720 ms | ±21 ms | 1× | 174 MB |
| Prettier, experimental CLI | 332 ms | ±18 ms | 2.2× faster | 320 MB |
| Biome | 70 ms | ±1 ms | 10× faster | 41 MB |
| Oxfmt | 119 ms | ±5 ms | 6× faster | 62 MB |

### Linting

| Tool | Median | Std dev | vs ESLint | Peak memory |
| --- | --- | --- | --- | --- |
| ESLint | 882 ms | ±45 ms | 1× | 260 MB |
| ESLint, `--concurrency=auto` | 957 ms | ±45 ms | 0.9× (slower) | 803 MB |
| Biome | 81 ms | ±6 ms | 11× faster | 48 MB |
| Oxlint | 61 ms | ±3 ms | 14× faster | 63 MB |

Biome skips one of the 161 files, `src/scripts/seed.ts`: it uses the old `import … assert { type: "json" }` syntax, which Biome doesn't parse. Prettier and Oxfmt accept it.

## How close to Prettier's output

VS Code was formatted with Prettier, then reformatted with each tool. The table counts what changed.

| Formatter | Files changed | Lines changed (of 6.6 million) |
| --- | --- | --- |
| Biome | 1,987 of 11,896 (17%) | about 29,600 added, 26,000 removed |
| Oxfmt | 1,326 of 11,896 (11%) | about 7,700 added, 5,100 removed |

Either way, more than 99.5% of lines come out the same as Prettier's. Neither formatter is a drop-in replacement on a codebase this size: switching produces a reformatting commit.

## What to keep in mind

- **The linters don't do the same work.** On VS Code:
  - ESLint reports 16,838 problems.
  - Oxlint reports 7,840.
  - Biome reports 90,775 (2,688 errors, 76,093 warnings, 11,994 infos), because its recommended preset includes style rules.
  
  The timing compares each tool's recommended setup, not identical rule sets.
- **Type-aware linting is not measured.**
  - typescript-eslint's typed rules, Biome's `types` domain and Oxlint's `--type-aware` mode each need a type-checked project. That is a separate benchmark.
- **ESLint's `--concurrency`** pays off on a large codebase (3.1× on VS Code). On a small one it is slightly slower than one thread, because starting the workers costs more than it saves. It also uses the most memory of any row (6.4 GB).
- **Memory**: Biome uses more memory than Oxc on VS Code: 1.9 GB to format and 3.3 GB to lint, against 455 MB and 339 MB.
- **One machine, one moment**: a 2021 laptop. A local Postgres container and an idle Next.js dev server were running. Read the ratios, not the absolute times.

## Found along the way

- **`biome migrate` (2.6.8) turns the recommended rules off.** It rewrites `"rules": { "recommended": true }` to `"rules": { "preset": "none" }`. On this site, that takes Biome from 227 findings to 2. Minimal reproduction:

  ```bash
  echo '{ "linter": { "rules": { "recommended": true } } }' > biome.json
  ```

  ```bash
  npx @biomejs/biome@2.6.8 migrate --write
  ```

  ```bash
  cat biome.json
  ```

  The output is `{"linter":{"rules":{"preset":"none"}}}`.
- **VS Code itself runs Oxlint next to ESLint.** Version 1.147 ships an `oxlint.config.ts` that converts its `eslint.config.js` rules, plus `oxlint` and `oxlint-tsgolint` in its devDependencies.

## Chart data for the article

The Chart block takes this as CSV: bar kind, two series. Prettier and ESLint each pair with the Rust tool doing the same job. "Parallel" is Prettier's experimental CLI with `ESLint --concurrency=auto`; say so in the text, since the label has to stay short to fit under its bar on a phone. Labels can't contain commas: the Chart block splits cells on every comma.

Title: **Formatting and linting VS Code (11,896 files), in seconds**

```csv
Toolchain,Format,Lint
Prettier + ESLint,143.04,123.96
Parallel Prettier + ESLint,66.56,39.54
Biome,3.08,5.70
Oxfmt + Oxlint,1.34,0.54
```

Source: **Benchmark on an Apple M1 Pro, 23 November 2026, median of 3 to 5 runs. Method and scripts: github.com/ThibaultWalterspieler/walterspieler.dev/tree/main/docs/benchmarks/2026-11-lint-format**
