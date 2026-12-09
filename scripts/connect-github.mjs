import readline from "node:readline/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function runGit(args, inherit = true) {
  return spawnSync("git", args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
    stdio: inherit ? "inherit" : "pipe",
  });
}

async function main() {
  console.log("============================================");
  console.log("   CONECTAR AO GITHUB — Projetos DEV-JM");
  console.log("============================================\n");
  console.log("Antes de continuar:");
  console.log("  1. Crie um repositório vazio no GitHub (ex: Projetos_DEV_JM).");
  console.log("     NÃO marque README, .gitignore nem licença.");
  console.log("  2. Copie a URL do repositório (ex: https://github.com/SEU-USUARIO/Projetos_DEV_JM.git).\n");

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const repoUrl = (await rl.question("Cole a URL do repositório GitHub: ")).trim();
  rl.close();

  if (!repoUrl) {
    console.log("\nOperação cancelada.");
    return;
  }

  const existing = runGit(["remote", "get-url", "origin"], false);
  if (existing.status === 0) {
    console.log(`\nAtualizando origin de ${existing.stdout.trim()} para ${repoUrl}...`);
    runGit(["remote", "set-url", "origin", repoUrl]);
  } else {
    console.log(`\nAdicionando origin: ${repoUrl}...`);
    runGit(["remote", "add", "origin", repoUrl]);
  }

  runGit(["branch", "-M", "main"]);
  console.log("\nEnviando projeto para o GitHub...\n");
  const push = runGit(["push", "-u", "origin", "main"]);

  if (push.status !== 0) {
    console.error("\n[ERRO] Não foi possível enviar. Confira a URL e se você está logado no Git.");
    process.exit(1);
  }

  console.log("\n============================================");
  console.log("  CONECTADO E ENVIADO!");
  console.log("  Último passo único no GitHub:");
  console.log("  1. Abra Settings -> Pages no seu repositório.");
  console.log('  2. Em "Build and deployment -> Source", escolha: GitHub Actions.');
  console.log("  3. Pronto! A cada PUBLICAR.bat o site atualiza sozinho.");
  console.log("============================================\n");
}

main().catch((err) => {
  console.error(`\n[ERRO] ${err.message}\n`);
  process.exit(1);
});
