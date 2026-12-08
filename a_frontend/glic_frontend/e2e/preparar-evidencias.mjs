import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Limpa as evidências da execução anterior para que a pasta reflita sempre a última execução. */
export default function prepararEvidencias() {
  const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "evidencias");
  for (const pasta of ["prints", "videos", "traces"]) {
    fs.rmSync(path.join(raiz, pasta), { recursive: true, force: true });
    fs.mkdirSync(path.join(raiz, pasta), { recursive: true });
  }
  fs.rmSync(path.join(raiz, "dashboard.html"), { force: true });
  fs.rmSync(path.join(raiz, "resultados.json"), { force: true });
}
