// Assembles a ready-to-upload folder for cPanel Node.js hosting.
// Run AFTER `npm run build`:   node deploy/package-cpanel.mjs
// Produces  ./deploy-cpanel/  → zip it and upload to your cPanel app root.
import { existsSync, rmSync, mkdirSync, cpSync, writeFileSync } from "fs";
import path from "path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");
const out = path.join(root, "deploy-cpanel");

if (!existsSync(standalone)) {
  console.error("✗ .next/standalone not found. Run `npm run build` first.");
  process.exit(1);
}

console.log("Packaging for cPanel…");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// 1) the standalone server + traced node_modules + server chunks
cpSync(standalone, out, { recursive: true });
// 2) static assets (not included in standalone by default)
cpSync(path.join(root, ".next", "static"), path.join(out, ".next", "static"), { recursive: true });
// 3) public folder (product photos, brand assets, committed images)
if (existsSync(path.join(root, "public"))) {
  cpSync(path.join(root, "public"), path.join(out, "public"), { recursive: true });
}
// 4) prisma schema (handy for running db push from the server if needed)
mkdirSync(path.join(out, "prisma"), { recursive: true });
cpSync(path.join(root, "prisma", "schema.prisma"), path.join(out, "prisma", "schema.prisma"));

// small readme inside the bundle
writeFileSync(
  path.join(out, "UPLOAD-README.txt"),
  [
    "Alpha Vibes — cPanel upload bundle",
    "==================================",
    "Upload EVERYTHING in this folder to your cPanel Node.js app root.",
    "Then in cPanel 'Setup Node.js App':",
    "  - Application startup file: server.js",
    "  - Add env vars: DATABASE_URL, AUTH_SECRET, NODE_ENV=production, HOSTNAME=0.0.0.0",
    "  - Click Restart.",
    "Full steps: see CPANEL-DEPLOY.md in the project.",
  ].join("\n")
);

console.log("✔ Done → ./deploy-cpanel");
console.log("  Zip that folder and upload it to your cPanel app root.");
