import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { execSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildAll } from "./build.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const PROJECTS_DIR = path.join(ROOT_DIR, "projetos");

const WARN_MB = 50;
const MAX_MB = 95;

function isGitIgnored(relPath) {
  const res = spawnSync("git", ["check-ignore", "-q", relPath], {
    cwd: ROOT_DIR,
    stdio: "ignore",
  });
  return res.status === 0;
}

function scanLargeFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT_DIR, full);
    if (entry.isDirectory()) {
      if (isGitIgnored(rel)) continue;
      scanLargeFiles(full, results);
    } else if (entry.isFile()) {
      const sizeMb = fs.statSync(full).size / (1024 * 1024);
      if (sizeMb >= WARN_MB && !isGitIgnored(rel)) {
        results.push({ rel, sizeMb });
      }
    }
  }
  return results;
}

function runGit(args, options = {}) {
  const res = spawnSync("git", args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
    stdio: options.inherit ? "inherit" : "pipe",
  });
  return res;
}

async function main() {
  console.log("============================================");
  console.log("   PUBLICAR — Projetos DEV-JM -> GitHub");
  console.log("============================================\n");

  // 1. Verifica arquivos muito grandes antes do Git
  const largeFiles = scanLargeFiles(PROJECTS_DIR);
  const blockingFiles = largeFiles.filter((f) => f.sizeMb >= MAX_MB);
  if (largeFiles.length > 0) {
    console.log("Arquivos grandes detectados em projetos/:");
    for (const f of largeFiles) {
      const tag = f.sizeMb >= MAX_MB ? "[BLOQUEADO > 95MB]" : "[AVISO > 50MB]";
      console.log(`  ${tag} ${f.rel} (${f.sizeMb.toFixed(1)} MB)`);
    }
    console.log("");
  }
  if (blockingFiles.length > 0) {
    console.error("O GitHub rejeita arquivos acima de 100 MB no Git.");
    console.error("Solução recomendada para .exe pesados:");
    console.error("  1. Remova o arquivo pesado da pasta do projeto.");
    console.error("  2. Suba o arquivo em GitHub Releases (suporta até 2 GB grátis).");
    console.error('  3. Cole o link direto no campo "downloadUrl" do project.json.\n');
    process.exit(1);
  }

  // 2. Valida e testa o build completo antes de subir
  try {
    buildAll();
  } catch (err) {
    console.error(`\n[CANCELADO] Corrija o erro de build antes de publicar:\n  ${err.message}\n`);
    process.exit(1);
  }

  // 3. Verifica repositório Git e mudanças
  const gitCheck = runGit(["rev-parse", "--is-inside-work-tree"]);
  if (gitCheck.status !== 0) {
    console.error("[ERRO] Esta pasta ainda não é um repositório Git. Rode: git init\n");
    process.exit(1);
  }

  const statusRes = runGit(["status", "--porcelain"]);
  const changes = (statusRes.stdout || "").trim();
  if (!changes) {
    console.log("Nenhuma alteração pendente para commitar.");
    const remoteCheck = runGit(["remote", "get-url", "origin"]);
    if (remoteCheck.status === 0) {
      console.log("Verificando se há commits locais pendentes de envio...");
      const pushRes = runGit(["push"], { inherit: true });
      if (pushRes.status === 0) {
        console.log("\nTudo sincronizado com o GitHub!");
      }
    } else {
      console.log('Dica: execute CONECTAR-GITHUB.bat quando criar seu repositório no GitHub.');
    }
    return;
  }

  console.log("Alterações detectadas:\n");
  runGit(["status", "--short"], { inherit: true });
  console.log("");

  // 4. Mensagem de commit (pode passar via argumento --msg "..." ou digitar / Enter para automática)
  let commitMessage = "";
  const msgFlagIdx = process.argv.indexOf("--msg");
  if (msgFlagIdx !== -1 && process.argv[msgFlagIdx + 1]) {
    commitMessage = process.argv[msgFlagIdx + 1];
  } else if (process.argv.includes("--auto")) {
    commitMessage = "";
  } else {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question("Mensagem da atualização (ou aperte ENTER para mensagem automática): ");
    rl.close();
    commitMessage = answer.trim();
  }

  if (!commitMessage) {
    const now = new Date();
    const stamp = `${now.toLocaleDateString("pt-BR")} ${now.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
    commitMessage = `Atualiza Projetos DEV-JM (${stamp})`;
  }

  // 5. Commit local
  runGit(["add", "-A"], { inherit: true });
  const commitRes = runGit(["commit", "-m", commitMessage], { inherit: true });
  if (commitRes.status !== 0) {
    console.error("\n[ERRO] Não foi possível criar o commit local.");
    process.exit(1);
  }

  // 6. Push para o GitHub (se origin estiver configurado)
  const remoteRes = runGit(["remote", "get-url", "origin"]);
  if (remoteRes.status !== 0 || !remoteRes.stdout.trim()) {
    console.log("\n[OK] Commit salvo localmente!");
    console.log("O repositório ainda não está conectado ao GitHub.");
    console.log("Quando criar o repo no GitHub, execute CONECTAR-GITHUB.bat para enviar tudo.\n");
    return;
  }

  console.log(`\nEnviando para ${remoteRes.stdout.trim()}...\n`);
  const branch = execSync("git branch --show-current", { cwd: ROOT_DIR, encoding: "utf8" }).trim() || "main";
  const pushRes = runGit(["push", "-u", "origin", branch], { inherit: true });

  if (pushRes.status !== 0) {
    console.error("\n[ERRO] Falha ao enviar para o GitHub. Verifique sua conexão ou autenticação Git.");
    process.exit(1);
  }

  console.log("\n============================================");
  console.log("  PUBLICADO COM SUCESSO!");
  console.log("  O GitHub Actions vai atualizar seu Site Loja");
  console.log("  no GitHub Pages em ~1 minuto.");
  console.log("============================================\n");
}

main().catch((err) => {
  console.error(`\n[ERRO] ${err.message}\n`);
  process.exit(1);
});
