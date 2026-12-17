import { copyFileSync, readdirSync, chmodSync } from "node:fs";

const source = new URL("../../python/src/fourmocks/", import.meta.url);
const destination = new URL("../dist/", import.meta.url);
for (const file of readdirSync(source).filter((file) => file.endsWith(".json"))) {
  copyFileSync(new URL(file, source), new URL(file, destination));
}
chmodSync(new URL("server.js", destination), 0o755);
