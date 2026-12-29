import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = resolve(rootDir, ".env");

const env = { ...process.env };
const pathKeys = Object.keys(env).filter((key) => key.toLowerCase() === "path");
const pathKey = pathKeys.find((key) => key === "Path") ?? pathKeys[0];

for (const key of pathKeys) {
  if (key !== pathKey) {
    delete env[key];
  }
}

for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.*)?\s*$/);

  if (!match) {
    continue;
  }

  const [, key, rawValue = ""] = match;
  env[key] = rawValue.trim().replace(/^['"]|['"]$/g, "");
}

const [target, port] = process.argv.slice(2);
const appDir = process.cwd();

const commands = {
  next: {
    cli: resolve(appDir, "node_modules/next/dist/bin/next"),
    args: ["dev", "--webpack", "--hostname", "0.0.0.0", "--port", port]
  },
  api: {
    cli: resolve(appDir, "node_modules/tsx/dist/cli.mjs"),
    args: ["watch", "src/main.ts"]
  }
};

const command = commands[target];

if (!command) {
  console.error(`Unknown dev:lan target: ${target}`);
  process.exit(1);
}

const child = spawn(process.execPath, [command.cli, ...command.args], {
  env,
  stdio: "inherit"
});

child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
