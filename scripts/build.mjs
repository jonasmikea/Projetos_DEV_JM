import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SITE_DIR = path.join(ROOT_DIR, "site");
const PROJECTS_DIR = path.join(ROOT_DIR, "projetos");
const DIST_DIR = path.join(ROOT_DIR, "dist");

const COVER_CANDIDATES = ["cover.png", "cover.jpg", "cover.jpeg", "cover.webp", "cover.svg"];
const IGNORED_COPY_NAMES = new Set([
  "node_modules",
  ".git",
  ".impeccable",
  ".DS_Store",
  "Thumbs.db",
  "project.json",
  "README.md",
  "cover.png",
  "cover.jpg",
  "cover.jpeg",
  "cover.webp",
  "cover.svg",
]);

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[idx]}`;
}

function getRepoHttpsUrl() {
  try {
    const raw = execSync("git remote get-url origin", {
      cwd: ROOT_DIR,
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    }).trim();
    if (!raw) return null;
    if (raw.startsWith("git@github.com:")) {
      return `https://github.com/${raw.slice("git@github.com:".length).replace(/\.git$/, "")}`;
    }
    if (raw.startsWith("https://") || raw.startsWith("http://")) {
      return raw.replace(/\.git$/, "");
    }
    return null;
  } catch {
    return null;
  }
}

function copyFiltered(src, dest, excludeNames = new Set()) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (excludeNames.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyFiltered(srcPath, destPath, excludeNames);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function getLatestMtimeIso(dir) {
  let latest = 0;
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      const full = path.join(current, entry.name);
      const stat = fs.statSync(full);
      if (stat.mtimeMs > latest) latest = stat.mtimeMs;
      if (entry.isDirectory()) walk(full);
    }
  }
  walk(dir);
  return latest ? new Date(latest).toISOString() : new Date().toISOString();
}

function resolveCover(projectDir, slug, customCover) {
  const candidates = customCover ? [customCover, ...COVER_CANDIDATES] : COVER_CANDIDATES;
  for (const rel of candidates) {
    const abs = path.join(projectDir, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      const ext = path.extname(abs).toLowerCase();
      const outDir = path.join(DIST_DIR, "covers");
      fs.mkdirSync(outDir, { recursive: true });
      const outName = `${slug}${ext}`;
      fs.copyFileSync(abs, path.join(outDir, outName));
      return `covers/${outName}`;
    }
  }
  return null;
}

function findLocalDownloadFile(projectDir, configuredFile) {
  if (configuredFile) {
    const abs = path.join(projectDir, configuredFile);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      return abs;
    }
    return null;
  }
  for (const sub of ["download", "release", "dist"]) {
    const folder = path.join(projectDir, sub);
    if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) continue;
    const files = fs
      .readdirSync(folder, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith(".") && e.name !== "README.md")
      .map((e) => path.join(folder, e.name));
    if (files.length > 0) return files[0];
  }
  return null;
}

function buildWebProject(projectDir, slug, meta) {
  const targetDir = path.join(DIST_DIR, "apps", slug);
  const pkgPath = path.join(projectDir, "package.json");
  let builtOutputDir = null;

  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    if (pkg.scripts && pkg.scripts.build) {
      console.log(`  [web-build] Compilando ${slug} via npm run build...`);
      const nodeModulesPath = path.join(projectDir, "node_modules");
      if (!fs.existsSync(nodeModulesPath)) {
        const hasLock = fs.existsSync(path.join(projectDir, "package-lock.json"));
        execSync(hasLock ? "npm ci" : "npm install", {
          cwd: projectDir,
          stdio: "inherit",
        });
      }
      execSync("npm run build", { cwd: projectDir, stdio: "inherit" });
      const candidates = [meta.buildDir, "dist", "build", "out"].filter(Boolean);
      for (const dirName of candidates) {
        const candidate = path.join(projectDir, dirName);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
          builtOutputDir = candidate;
          break;
        }
      }
      if (!builtOutputDir) {
        throw new Error(`Build de "${slug}" concluiu, mas nenhuma pasta dist/build/out foi encontrada.`);
      }
    }
  }

  if (builtOutputDir) {
    copyFiltered(builtOutputDir, targetDir);
  } else {
    copyFiltered(projectDir, targetDir, IGNORED_COPY_NAMES);
  }

  const entry = (meta.entry || "index.html").replace(/^\/+/, "");
  const entryPath = path.join(targetDir, entry);
  if (!fs.existsSync(entryPath)) {
    throw new Error(`Projeto web "${slug}" não possui arquivo de entrada "${entry}".`);
  }

  return entry === "index.html" ? `apps/${slug}/` : `apps/${slug}/${entry}`;
}

export function buildAll() {
  const startedAt = Date.now();
  console.log("\n=== Build: Projetos DEV-JM ===\n");

  if (!fs.existsSync(SITE_DIR)) {
    throw new Error(`Pasta do site não encontrada em: ${SITE_DIR}`);
  }

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // 1. Copia a base do Site Loja
  copyFiltered(SITE_DIR, DIST_DIR);
  fs.writeFileSync(path.join(DIST_DIR, ".nojekyll"), "", "utf8");

  // 2. Descobre e processa todos os mini projetos
  const repoUrl = getRepoHttpsUrl();
  const projects = [];
  let draftCount = 0;
  let skippedCount = 0;

  if (fs.existsSync(PROJECTS_DIR)) {
    const entries = fs
      .readdirSync(PROJECTS_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith("_") && !e.name.startsWith("."))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    for (const entry of entries) {
      const slug = entry.name;
      const projectDir = path.join(PROJECTS_DIR, slug);
      const metaPath = path.join(projectDir, "project.json");

      if (!fs.existsSync(metaPath)) {
        console.warn(`  [ignorado] projetos/${slug} não tem project.json`);
        skippedCount += 1;
        continue;
      }

      let meta;
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      } catch (err) {
        throw new Error(`JSON inválido em projetos/${slug}/project.json: ${err.message}`);
      }

      if (meta.published === false) {
        console.log(`  [rascunho] ${slug} (published: false — não listado na loja)`);
        draftCount += 1;
        continue;
      }

      const type = ["web", "download", "external"].includes(meta.type) ? meta.type : "web";
      const cover = resolveCover(projectDir, slug, meta.cover);
      let actionUrl = null;
      let fileName = null;
      let fileExt = null;
      let fileSizeBytes = null;
      let fileSizeLabel = meta.fileSize || null;
      let isExternalAction = false;

      if (type === "web") {
        actionUrl = buildWebProject(projectDir, slug, meta);
        console.log(`  [web]      ${meta.name || slug} -> ${actionUrl}`);
      } else if (type === "download") {
        if (meta.downloadUrl) {
          actionUrl = meta.downloadUrl;
          isExternalAction = true;
          fileName = meta.fileName || path.basename(new URL(meta.downloadUrl).pathname) || `${slug}.exe`;
          fileExt = path.extname(fileName).toLowerCase() || ".exe";
          console.log(`  [download] ${meta.name || slug} -> link externo (${fileName})`);
        } else {
          const localFile = findLocalDownloadFile(projectDir, meta.downloadFile);
          if (!localFile) {
            throw new Error(
              `Projeto download "${slug}" precisa de um arquivo em projetos/${slug}/download/ ou do campo "downloadUrl" no project.json.`
            );
          }
          const stat = fs.statSync(localFile);
          fileName = path.basename(localFile);
          fileExt = path.extname(fileName).toLowerCase();
          fileSizeBytes = stat.size;
          fileSizeLabel = formatBytes(stat.size);

          const outDir = path.join(DIST_DIR, "downloads", slug);
          fs.mkdirSync(outDir, { recursive: true });
          fs.copyFileSync(localFile, path.join(outDir, fileName));
          actionUrl = `downloads/${slug}/${encodeURIComponent(fileName)}`;
          console.log(`  [download] ${meta.name || slug} -> ${fileName} (${fileSizeLabel})`);
        }
      } else if (type === "external") {
        if (!meta.externalUrl) {
          throw new Error(`Projeto external "${slug}" precisa do campo "externalUrl" no project.json.`);
        }
        actionUrl = meta.externalUrl;
        isExternalAction = true;
        console.log(`  [external] ${meta.name || slug} -> ${actionUrl}`);
      }

      const tags = Array.isArray(meta.tags)
        ? meta.tags.map((t) => String(t).trim()).filter(Boolean)
        : [];
      const instructions = Array.isArray(meta.instructions)
        ? meta.instructions.map((s) => String(s).trim()).filter(Boolean)
        : [];
      const extraDownloads = Array.isArray(meta.extraDownloads)
        ? meta.extraDownloads
            .filter((item) => item && item.url)
            .map((item) => ({
              label: String(item.label || item.fileName || "Download alternativo"),
              fileName: item.fileName ? String(item.fileName) : null,
              fileSize: item.fileSize ? String(item.fileSize) : null,
              url: String(item.url),
            }))
        : [];

      projects.push({
        slug,
        name: meta.name || slug,
        description: meta.description || "Mini projeto do ecossistema Projetos DEV-JM.",
        longDescription: meta.longDescription || meta.description || "",
        type,
        category: meta.category || "Utilidades",
        version: meta.version || "1.0.0",
        tags,
        icon: meta.icon || (type === "download" ? "download" : type === "external" ? "globe" : "grid"),
        platform:
          meta.platform ||
          (type === "web" ? "Navegador" : type === "download" ? "Windows / Local" : "Web Externa"),
        featured: Boolean(meta.featured),
        order: Number.isFinite(Number(meta.order)) ? Number(meta.order) : 999,
        cover,
        url: actionUrl,
        isExternalAction,
        fileName,
        fileExt,
        fileSizeBytes,
        fileSizeLabel,
        extraDownloads,
        instructions,
        updatedAt: meta.updatedAt || getLatestMtimeIso(projectDir),
        siteUrl: meta.siteUrl || meta.demoUrl || null,
        sourceUrl:
          meta.sourceUrl === null
            ? null
            : meta.sourceUrl || (repoUrl ? `${repoUrl}/tree/main/projetos/${slug}` : null),
      });
    }
  }

  // 2b. Mescla projetos de repositórios próprios listados em site/external-projects.json (para CI / GitHub Actions)
  const externalManifestPath = path.join(SITE_DIR, "external-projects.json");
  if (fs.existsSync(externalManifestPath)) {
    const existingSlugs = new Set(projects.map((p) => p.slug.toLowerCase()));
    const externalList = JSON.parse(fs.readFileSync(externalManifestPath, "utf8"));
    for (const meta of Array.isArray(externalList) ? externalList : []) {
      if (!meta || !meta.slug || meta.published === false) continue;
      if (existingSlugs.has(String(meta.slug).toLowerCase())) continue;
      const slug = String(meta.slug);
      const type = ["web", "download", "external"].includes(meta.type) ? meta.type : "download";
      const actionUrl = meta.downloadUrl || meta.externalUrl || meta.siteUrl || "#";
      const fileName = meta.fileName || null;
      const fileExt = fileName ? path.extname(fileName).toLowerCase() : null;
      const tags = Array.isArray(meta.tags) ? meta.tags.map((t) => String(t).trim()).filter(Boolean) : [];
      const instructions = Array.isArray(meta.instructions)
        ? meta.instructions.map((s) => String(s).trim()).filter(Boolean)
        : [];
      const extraDownloads = Array.isArray(meta.extraDownloads)
        ? meta.extraDownloads
            .filter((item) => item && item.url)
            .map((item) => ({
              label: String(item.label || item.fileName || "Download alternativo"),
              fileName: item.fileName ? String(item.fileName) : null,
              fileSize: item.fileSize ? String(item.fileSize) : null,
              url: String(item.url),
            }))
        : [];
      projects.push({
        slug,
        name: meta.name || slug,
        description: meta.description || "Projeto do ecossistema Projetos DEV-JM.",
        longDescription: meta.longDescription || meta.description || "",
        type,
        category: meta.category || "Utilidades",
        version: meta.version || "1.0.0",
        tags,
        icon: meta.icon || "download",
        platform: meta.platform || "App",
        featured: Boolean(meta.featured),
        order: Number.isFinite(Number(meta.order)) ? Number(meta.order) : 999,
        cover: meta.cover || null,
        url: actionUrl,
        isExternalAction: true,
        fileName,
        fileExt,
        fileSizeBytes: null,
        fileSizeLabel: meta.fileSize || null,
        extraDownloads,
        instructions,
        updatedAt: meta.updatedAt || new Date().toISOString(),
        siteUrl: meta.siteUrl || meta.demoUrl || null,
        sourceUrl: meta.sourceUrl || null,
      });
      console.log(`  [externo]  ${meta.name || slug} -> ${fileName || actionUrl}`);
    }
  }

  // Ordenação: campo order explícito primeiro, depois destaques, depois alfabético
  projects.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.name.localeCompare(b.name, "pt-BR");
  });

  const counts = {
    total: projects.length,
    web: projects.filter((p) => p.type === "web").length,
    download: projects.filter((p) => p.type === "download").length,
    external: projects.filter((p) => p.type === "external").length,
    drafts: draftCount,
  };

  const catalog = {
    siteTitle: "Projetos DEV-JM",
    generatedAt: new Date().toISOString(),
    repoUrl,
    counts,
    projects,
  };

  fs.writeFileSync(path.join(DIST_DIR, "catalog.json"), JSON.stringify(catalog, null, 2), "utf8");

  const elapsed = Date.now() - startedAt;
  console.log(
    `\nBuild concluído em ${elapsed}ms -> ${counts.total} publicados (${counts.web} web, ${counts.download} download, ${counts.external} externos; ${draftCount} rascunhos; ${skippedCount} ignorados).`
  );
  console.log(`Saída pronta em: ${DIST_DIR}\n`);
  return catalog;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  try {
    buildAll();
  } catch (err) {
    console.error(`\n[ERRO NO BUILD] ${err.message}\n`);
    process.exit(1);
  }
}
