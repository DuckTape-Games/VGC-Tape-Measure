/** Check both alias and relative dependencies across feature boundaries. */
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, extname, relative, resolve, sep } from "node:path";
import process from "node:process";

const root = resolve(process.argv[2] ?? process.cwd());
const problems = [];
const files = new Map();
const extensions = [".ts", ".tsx", ".mjs"];

async function collect(dir) {
  for (const entry of await readdir(resolve(root, dir), { withFileTypes: true })) {
    const path = resolve(root, dir, entry.name);
    if (entry.isDirectory()) await collect(relative(root, path));
    else if (extensions.includes(extname(path))) files.set(path, await readFile(path, "utf8"));
  }
}
for (const dir of ["app", "features", "shared", "tests"]) await collect(dir);

function resolveImport(from, specifier) {
  if (!specifier.startsWith("@/") && !specifier.startsWith(".")) return null;
  const base = specifier.startsWith("@/") ? resolve(root, specifier.slice(2)) : resolve(dirname(from), specifier);
  return [base, ...extensions.map((ext) => base + ext), ...extensions.map((ext) => resolve(base, "index" + ext))].find((path) => files.has(path)) ?? base;
}

function dependencies(path) {
  const source = files.get(path) ?? "";
  const matches = [...source.replace(/typeof\s+import\s*\(/g, "typeImport(").matchAll(/(?:import|export)\s+(?!type\b)(?:\{[\s\S]*?\}|[^;\n]+?)\s+from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g)];
  return matches.map((match) => resolveImport(path, match[1] ?? match[2])).filter(Boolean);
}

// Only runtime edges participate; a type-only dependency cannot cause an initialization cycle.
const complete = new Set();
const visiting = new Set();
function checkCycle(path, chain) {
  if (visiting.has(path)) {
    problems.push("Circular import: " + [...chain.slice(chain.indexOf(path)), path].map((file) => relative(root, file)).join(" -> "));
    return;
  }
  if (complete.has(path)) return;
  visiting.add(path);
  for (const child of dependencies(path)) if (files.has(child)) checkCycle(child, [...chain, path]);
  visiting.delete(path);
  complete.add(path);
}
for (const path of files.keys()) checkCycle(path, []);

for (const path of files.keys()) {
  const from = relative(root, path);
  const owner = from.startsWith("features" + sep) ? from.split(sep)[1] : null;
  for (const target of dependencies(path)) {
    const to = relative(root, target);
    const parts = to.split(sep);
    if (from.startsWith("shared" + sep) && parts[0] === "features") problems.push(`${from}: shared cannot import ${to}`);
    if (parts[0] !== "features") continue;
    if (parts[2] === "testing.ts" && !from.startsWith("tests" + sep)) problems.push(`${from}: testing entry point is only for tests (${to})`);
    if (owner !== parts[1] && !["index.ts", "server.ts", "testing.ts"].includes(parts.slice(2).join(sep))) problems.push(`${from}: import ${parts[1]} through its public entry point, not ${to}`);
    if (parts[2] === "server.ts" && (from.startsWith("app" + sep) && !from.startsWith(`app${sep}api${sep}`))) problems.push(`${from}: server entry point in page code (${to})`);
  }
}

// Walk imports and re-exports from every client module. A server-only module
// must not be reachable even through a feature index or a relative re-export.
const visited = new Set();
function walk(path, origin) {
  if (visited.has(path)) return;
  visited.add(path);
  const name = relative(root, path);
  if (name.split(sep).includes("server") || name.endsWith(`${sep}server.ts`)) problems.push(`${origin}: browser graph reaches server-only ${name}`);
  for (const target of dependencies(path)) if (files.has(target)) walk(target, origin);
}
for (const [path, source] of files) if (source.startsWith('"use client"') || source.includes('\n"use client";')) walk(path, relative(root, path));

for (const feature of await readdir(resolve(root, "features"), { withFileTypes: true })) {
  if (feature.isDirectory() && !(await stat(resolve(root, "features", feature.name, "index.ts")).catch(() => null))?.isFile()) problems.push(`features/${feature.name}: missing public index.ts`);
}
if (problems.length) {
  console.error("Architecture boundary check failed:\n" + [...new Set(problems)].map((problem) => `- ${problem}`).join("\n"));
  process.exit(1);
}
console.log("Architecture boundaries passed.");
