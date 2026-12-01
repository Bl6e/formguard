import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const manifest = JSON.parse(fs.readFileSync(path.resolve("extension/manifest.json"), "utf8"));
const distDir = path.resolve("dist");
fs.mkdirSync(distDir, { recursive: true });

const zipPath = path.join(distDir, `formguard-v${manifest.version}.zip`);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

const sourceGlob = path.resolve("extension/*");
execFileSync(
  "powershell",
  [
    "-NoProfile",
    "-Command",
    `Compress-Archive -Path '${sourceGlob}' -DestinationPath '${zipPath}' -Force`
  ],
  { stdio: "inherit" }
);

const stat = fs.statSync(zipPath);
console.log(`Packaged ${zipPath} (${stat.size} bytes)`);
