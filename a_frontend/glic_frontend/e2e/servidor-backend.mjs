/**
 * Sobe a API (Spring Boot) para os testes E2E no perfil "demo": banco H2 em memória com os dados iniciais
 * do DataInitializer. Cada execução começa com o banco limpo.
 * Requer Java 21 (JAVA_HOME configurado). Não depende de MySQL instalado.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pastaBackend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../b_backend/glic");
const windows = process.platform === "win32";

const argumentos = ["-q", "spring-boot:run"];
const [comando, args] = windows
  ? ["cmd.exe", ["/d", "/c", path.join(pastaBackend, "mvnw.cmd"), ...argumentos]]
  : [path.join(pastaBackend, "mvnw"), argumentos];

const processo = spawn(comando, args, {
  cwd: pastaBackend,
  stdio: "inherit",
  env: {
    ...process.env,
    SPRING_PROFILES_ACTIVE: "demo"
  }
});

const encerrar = () => processo.kill();
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
processo.on("exit", codigo => process.exit(codigo ?? 0));
