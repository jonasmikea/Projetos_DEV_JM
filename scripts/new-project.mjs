import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const PROJECTS_DIR = path.join(ROOT_DIR, "projetos");

function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log("============================================");
  console.log("   NOVO MINI PROJETO — Projetos DEV-JM");
  console.log("============================================\n");

  const name = (await rl.question("Nome do mini projeto (ex: Y5P, IPTV.2): ")).trim();
  if (!name) {
    console.log("Operação cancelada: informe um nome.");
    rl.close();
    return;
  }

  const defaultSlug = slugify(name) || "novo-projeto";
  const slugInput = (await rl.question(`Pasta do projeto [${defaultSlug}]: `)).trim();
  const slug = slugify(slugInput || defaultSlug);

  const projectDir = path.join(PROJECTS_DIR, slug);
  if (fs.existsSync(projectDir)) {
    console.error(`\n[ERRO] Já existe uma pasta em projetos/${slug}.\n`);
    rl.close();
    process.exit(1);
  }

  console.log("\nTipo do projeto:");
  console.log("  1 - Web App (HTML/JS/React rodando direto no navegador)");
  console.log("  2 - Download (.exe, .zip, script Python ou ferramenta local)");
  console.log("  3 - Link Externo (site/serviço hospedado fora)");
  const typeChoice = (await rl.question("Escolha [1]: ")).trim() || "1";
  const type = typeChoice === "2" ? "download" : typeChoice === "3" ? "external" : "web";

  const category = (await rl.question("Categoria (ex: Imagem, Vídeo, Produtividade, Sistema) [Utilidades]: ")).trim() || "Utilidades";
  const description =
    (await rl.question("Descrição curta: ")).trim() || `Mini projeto ${name} do ecossistema Projetos DEV-JM.`;

  let externalUrl = "";
  if (type === "external") {
    externalUrl = (await rl.question("URL externa (https://...): ")).trim();
  }

  rl.close();

  fs.mkdirSync(projectDir, { recursive: true });

  const meta = {
    name,
    description,
    longDescription: description,
    type,
    category,
    version: "1.0.0",
    tags: [category.toLowerCase()],
    icon: type === "download" ? "download" : type === "external" ? "globe" : "grid",
    platform: type === "web" ? "Navegador" : type === "download" ? "Windows" : "Web Externa",
    featured: false,
    published: true,
    instructions:
      type === "web"
        ? ["Clique em Abrir App para iniciar direto no navegador."]
        : type === "download"
          ? ["Baixe o arquivo clicando no botão Baixar.", "Execute o programa no seu computador."]
          : ["Clique no botão para abrir o projeto em uma nova aba."],
  };

  if (type === "web") {
    meta.entry = "index.html";
    const starterHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${name} — Projetos DEV-JM</title>
  <style>
    :root { color-scheme: light; font-family: "IBM Plex Sans", system-ui, -apple-system, sans-serif; }
    body { margin: 0; min-height: 100vh; background: #f3f5f8; color: #0f172a; display: grid; place-items: center; padding: 24px; }
    main { max-width: 640px; width: 100%; background: #fff; border: 1px solid #dce2ea; border-radius: 14px; padding: 32px; }
    a { color: #c23c16; text-decoration: none; font-weight: 600; font-size: 14px; }
    h1 { margin: 12px 0 8px; font-size: 28px; }
    p { color: #334155; line-height: 1.6; }
  </style>
</head>
<body>
  <main>
    <a href="../../">← Voltar para Projetos DEV-JM</a>
    <h1>${name}</h1>
    <p>${description}</p>
    <p>Edite <code>projetos/${slug}/index.html</code> para construir seu mini app.</p>
  </main>
</body>
</html>
`;
    fs.writeFileSync(path.join(projectDir, "index.html"), starterHtml, "utf8");
  } else if (type === "download") {
    meta.downloadFile = "";
    meta.downloadUrl = "";
    fs.mkdirSync(path.join(projectDir, "download"), { recursive: true });
    fs.writeFileSync(
      path.join(projectDir, "download", "COLOQUE-SEU-ARQUIVO-AQUI.txt"),
      `Coloque aqui o seu .exe, .zip ou script (até 50 MB).\nApague este arquivo de aviso depois.\n\nPara arquivos maiores que 50 MB, suba em GitHub Releases e preencha "downloadUrl" no project.json.\n`,
      "utf8"
    );
  } else if (type === "external") {
    meta.externalUrl = externalUrl || "https://example.com";
  }

  fs.writeFileSync(path.join(projectDir, "project.json"), JSON.stringify(meta, null, 2) + "\n", "utf8");

  console.log(`\n[CRIADO] Projeto pronto em: projetos/${slug}`);
  if (type === "web") {
    console.log(`  Edite: projetos/${slug}/index.html`);
  } else if (type === "download") {
    console.log(`  Coloque seu .exe/.zip em: projetos/${slug}/download/`);
    console.log(`  (Ou preencha "downloadUrl" no project.json se for > 50 MB)`);
  }
  console.log("  Depois rode PREVIA-LOCAL.bat para testar ou PUBLICAR.bat para subir pro GitHub.\n");
}

main().catch((err) => {
  console.error(`\n[ERRO] ${err.message}\n`);
  process.exit(1);
});
