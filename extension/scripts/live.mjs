// npm run live: keep this checkout on the latest pushed code and rebuild it, so the copy of Glance
// that Chrome loads (Load unpacked → extension/dist) is always current. Leave it running.
//
// Every minute it fetches. When the branch's upstream has new commits and you have no local edits,
// it pulls (fast-forward only), reinstalls packages if the lockfile changed, and rebuilds. Editing
// src/lib/keys.local.js also triggers a rebuild. Each build writes dist/build.json; the extension
// sees the new id and reloads itself while the side panel is closed, or offers "Update now" if open.
//
//   npm run live                 # check every 60 s
//   npm run live -- --every 20   # check every 20 s
import { execSync } from "node:child_process";
import { existsSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const every = Number(process.argv[process.argv.indexOf("--every") + 1]) || 60;
const keysFile = path.join(root, "src/lib/keys.local.js");
const run = (cmd, quiet = true) => String(execSync(cmd, { cwd: root, stdio: quiet ? "pipe" : "inherit" }) ?? "").trim();
const git = (args) => run(`git ${args}`);
const time = () => new Date().toLocaleTimeString();
const log = (msg) => console.log(`${time()}  ${msg}`);
const keysStamp = () => (existsSync(keysFile) ? statSync(keysFile).mtimeMs : 0);

function build(reason) {
  log(`Building (${reason})…`);
  const t0 = Date.now();
  try {
    run("npm run build", false);
    run("npm run build:sim");
  } catch (e) {
    log(`Build failed: ${String(e.stderr || e.message || e).trim().split("\n").slice(-3).join(" | ")}`);
    log("Glance keeps the last good build until the next try.");
    return false;
  }
  const commit = git("rev-parse --short HEAD");
  writeFileSync(path.join(root, "dist/build.json"), JSON.stringify({ live: true, id: `${commit}-${Date.now()}`, commit, builtAt: new Date().toISOString() }) + "\n");
  log(`Built ${commit} in ${Math.round((Date.now() - t0) / 1000)} s. Chrome picks it up the next time the Glance panel is closed.`);
  return true;
}

let keys = keysStamp();
if (!keys) log("No src/lib/keys.local.js yet: Glance will ask for keys in Settings. See keys.local.example.js.");
let upstream = "";
try { upstream = git("rev-parse --abbrev-ref --symbolic-full-name @{u}"); } catch { /* no upstream */ }
log(upstream ? `Following ${upstream}, checking every ${every} s. Load extension/dist in chrome://extensions once.` : "This branch has no upstream, so only local rebuilds happen.");
build("start");

let busy = false;
setInterval(() => {
  if (busy) return;
  busy = true;
  try {
    if (keysStamp() !== keys) { keys = keysStamp(); build("keys changed"); }
    if (!upstream) return;
    git("fetch --quiet");
    const here = git("rev-parse HEAD"), there = git("rev-parse @{u}");
    if (here === there) return;
    if (git("status --porcelain --untracked-files=no")) { log(`New commits on ${upstream}, but you have local edits here. Commit or stash them to get updates.`); return; }
    try { git("merge-base --is-ancestor HEAD @{u}"); } catch { log(`This branch and ${upstream} have both moved on. Pull by hand to sort it out.`); return; }
    const lockChanged = git(`diff --name-only ${here} ${there} -- package-lock.json`) !== "";
    git("pull --ff-only --quiet");
    log(`Pulled ${git(`log --oneline ${here}..HEAD`).split("\n").length} new commit(s).`);
    if (lockChanged) { log("Packages changed, installing…"); run("npm ci", false); }
    build("new commits");
  } catch (e) {
    log(`Update check failed: ${String(e.message || e).split("\n")[0]}`);
  } finally { busy = false; }
}, every * 1000);
