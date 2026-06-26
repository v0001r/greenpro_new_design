/**
 * Vendor UI on port 3001 only. API calls use port 3000 (see lib/apiEnv.ts).
 */
import { spawn, execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const VENDOR_PORT = "3001";

const vendorRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function stopListenerOnPort(port) {
  try {
    if (process.platform === "win32") {
      const out = execSync(`netstat -ano | findstr ":${port}" | findstr "LISTENING"`, {
        encoding: "utf8",
      });
      for (const line of out.split(/\r?\n/)) {
        if (!line.includes("LISTENING")) continue;
        const pid = line.trim().split(/\s+/).pop();
        if (!pid || pid === "0") continue;
        console.warn(`[vendor] Stopping process on port ${port} (PID ${pid})…`);
        execSync(`taskkill /F /PID ${pid}`, { stdio: "ignore" });
      }
      return;
    }
    execSync(`lsof -ti :${port} | xargs kill -9 2>/dev/null`, { stdio: "ignore", shell: true });
  } catch {
    /* port already free */
  }
}

// Clear wrong ports from earlier runs (3002) and stale 3001 instances
stopListenerOnPort("3002");
stopListenerOnPort("3001");

const env = { ...process.env, PORT: VENDOR_PORT };
delete env.npm_config_port;

console.log(`\n[vendor] UI: http://localhost:${VENDOR_PORT}/vendor  |  API: http://localhost:3000\n`);

function resolveNextBin() {
  const candidates = [
    path.join(vendorRoot, "node_modules", "next", "dist", "bin", "next"),
    path.join(vendorRoot, "..", "node_modules", "next", "dist", "bin", "next"),
  ];
  for (const bin of candidates) {
    if (existsSync(bin)) return bin;
  }
  return "next";
}

const nextBin = resolveNextBin();
const child = spawn(process.execPath, [nextBin, "dev", "-p", VENDOR_PORT, "--port", VENDOR_PORT], {
  cwd: vendorRoot,
  stdio: "inherit",
  env,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
