/**
 * Sobe a API (Spring Boot) para os testes E2E com banco H2 em memória no modo MySQL.
 * Cada execução começa com o banco limpo e os dados iniciais do DataInitializer.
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
    GLIC_DATABASE_URL: "jdbc:h2:mem:glic-e2e;MODE=MySQL",
    SPRING_DATASOURCE_DRIVER_CLASS_NAME: "org.h2.Driver",
    GLIC_DATABASE_USER: "sa",
    GLIC_DATABASE_PASSWORD: "",
    SPRING_JPA_SHOW_SQL: "false"
  }
});

const encerrar = () => processo.kill();
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
processo.on("exit", codigo => process.exit(codigo ?? 0));
