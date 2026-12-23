const SUPABASE_URL = "https://djwjcqxacljopphowbfk.supabase.co";
const SUPABASE_KEY = "sb_publishable_mSvpSyjMSJF6qYm6iEWM1A_oNTC-exP";

function trackDownloadEvent({ project_slug, platform, app_version, file_name, source = "site-loja" }) {
  try {
    void fetch(`${SUPABASE_URL}/rest/v1/download_events`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        project_slug: String(project_slug || "desconhecido").slice(0, 64),
        platform: String(platform || "Outro").slice(0, 48),
        app_version: String(app_version || "1.0.0").slice(0, 32),
        file_name: String(file_name || "arquivo").slice(0, 160),
        source,
      }),
    });
  } catch {
    // Nunca atrasar ou bloquear o download
  }
}

function inferDownloadPlatform(project, fileName) {
  const lower = String(fileName || project.fileName || "").toLowerCase();
  if (lower.endsWith(".apk")) return project.slug === "JMTV" ? "Android / TV Box (APK)" : "Android (APK)";
  if (lower.endsWith(".exe") && lower.includes("portable")) return "Windows (Portátil)";
  if (lower.endsWith(".exe") && lower === "posterprintjm.exe") return "Windows (Portátil)";
  if (lower.endsWith(".exe")) return "Windows (Instalador)";
  return project.platform || "Outro";
}

function getPlatformBuckets(project) {
  const hay = `${project.platform || ""} ${(project.tags || []).join(" ")} ${project.fileName || ""}`.toLowerCase();
  const buckets = new Set();
  if (hay.includes("android") || hay.includes(".apk")) buckets.add("android");
  if (hay.includes("windows") || hay.includes(".exe") || hay.includes("desktop")) buckets.add("windows");
  if (hay.includes("android-tv") || hay.includes("android tv") || hay.includes("tv box") || hay.includes("iptv")) {
    buckets.add("tv");
  }
  return buckets;
}

function getPlatformShortLabel(project) {
  const slug = String(project.slug || "").toLowerCase();
  if (slug === "jmtv") return "TV & Celular";
  const hay = `${project.platform || ""} ${project.fileName || ""}`.toLowerCase();
  if (hay.includes("android") || hay.includes(".apk")) return "Android";
  if (hay.includes("windows") || hay.includes(".exe")) return "Windows";
  return project.platform || "App";
}

function getRowDisplayTitle(project) {
  return String(project.name || "")
    .replace(/\s*\((Android|Windows)\)\s*$/i, "")
    .trim();
}

function getPlatformBadgeClass(project) {
  const slug = String(project.slug || "").toLowerCase();
  if (slug === "jmtv") return "badge-tv";
  const hay = `${project.platform || ""} ${project.fileName || ""}`.toLowerCase();
  if (hay.includes("android") || hay.includes(".apk")) return "badge-android";
  if (hay.includes("windows") || hay.includes(".exe")) return "badge-windows";
  return "badge-web";
}

function getDownloaderCode(project) {
  if (String(project.slug || "").toLowerCase() === "jmtv") return "6465510";
  const text = (project.instructions || []).join(" ");
  const match = text.match(/c[oó]digo\s+(\d{5,8})/i);
  return match ? match[1] : null;
}

const ICONS = {
  image: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
  smartphone: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>`,
  tv: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="13" rx="2"/><path d="m17 2-5 4-5-4"/></svg>`,
  download: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>`,
  grid: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
};

const state = {
  catalog: null,
  platform: "all",
  activeProject: null,
  totalDownloads: null,
  toastTimer: null,
};

const els = {
  list: document.getElementById("appStoreList"),
  emptyState: document.getElementById("emptyState"),
  emptyStateTitle: document.getElementById("emptyStateTitle"),
  emptyStateText: document.getElementById("emptyStateText"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  platformTabs: document.getElementById("platformTabs"),
  countAll: document.getElementById("countAll"),
  countAndroid: document.getElementById("countAndroid"),
  countWindows: document.getElementById("countWindows"),
  countTv: document.getElementById("countTv"),
  storeMeta: document.getElementById("storeMeta"),
  catalogStats: document.getElementById("catalogStats"),
  footerUpdated: document.getElementById("footerUpdated"),
  repoLink: document.getElementById("repoLink"),
  themeToggle: document.getElementById("themeToggle"),
  shareStoreBtn: document.getElementById("shareStoreBtn"),
  shareStoreLabel: document.getElementById("shareStoreLabel"),
  inAppBanner: document.getElementById("inAppBanner"),
  copyUrlInAppBtn: document.getElementById("copyUrlInAppBtn"),
  drawerBackdrop: document.getElementById("drawerBackdrop"),
  drawer: document.getElementById("projectDrawer"),
  drawerClose: document.getElementById("drawerClose"),
  drawerBadges: document.getElementById("drawerBadges"),
  drawerIcon: document.getElementById("drawerIcon"),
  drawerTitle: document.getElementById("drawerTitle"),
  drawerPlatform: document.getElementById("drawerPlatform"),
  drawerSpecs: document.getElementById("drawerSpecs"),
  drawerPrimaryBtn: document.getElementById("drawerPrimaryBtn"),
  drawerShareBtn: document.getElementById("drawerShareBtn"),
  drawerSiteBtn: document.getElementById("drawerSiteBtn"),
  drawerDownloaderWrap: document.getElementById("drawerDownloaderWrap"),
  drawerDownloaderCode: document.getElementById("drawerDownloaderCode"),
  drawerCopyCodeBtn: document.getElementById("drawerCopyCodeBtn"),
  drawerExtrasWrap: document.getElementById("drawerExtrasWrap"),
  drawerExtras: document.getElementById("drawerExtras"),
  drawerDesc: document.getElementById("drawerDesc"),
  drawerInstructionsWrap: document.getElementById("drawerInstructionsWrap"),
  drawerInstructions: document.getElementById("drawerInstructions"),
  drawerTagsWrap: document.getElementById("drawerTagsWrap"),
  drawerTags: document.getElementById("drawerTags"),
  drawerSacBtn: document.getElementById("drawerSacBtn"),
  drawerSourceBtn: document.getElementById("drawerSourceBtn"),
  toast: document.getElementById("toast"),
};

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function showToast(message) {
  if (!els.toast) return;
  els.toast.textContent = message;
  els.toast.hidden = false;
  els.toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.classList.remove("is-visible");
    setTimeout(() => {
      els.toast.hidden = true;
    }, 180);
  }, 2400);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
    return true;
  } catch {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
      return true;
    } catch {
      showToast("Não foi possível copiar automaticamente.");
      return false;
    } finally {
      temp.remove();
    }
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem("devjm-theme");
  } catch {
    saved = null;
  }
  const initial = saved === "light" || saved === "dark" ? saved : "dark";
  applyTheme(initial);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#090C11" : "#F5F7FA");
  }
  try {
    localStorage.setItem("devjm-theme", theme);
  } catch {
    // Ignore storage errors in private webviews
  }
}

function detectInAppBrowser() {
  const ua = navigator.userAgent || "";
  const isInApp = /Instagram|FBAN|FBAV|Musical_ly|BytedanceWebview|TikTok/i.test(ua);
  if (isInApp && els.inAppBanner) {
    els.inAppBanner.hidden = false;
  }
}

function renderAppIconMarkup(project) {
  if (project.cover) {
    const isSvg = String(project.cover).toLowerCase().endsWith(".svg");
    return `<img src="./${escapeHtml(project.cover)}" alt="" loading="lazy" class="${isSvg ? "is-cover-svg" : "is-cover-img"}" />`;
  }
  return ICONS[project.icon] || ICONS.grid;
}

function getFilteredProjects() {
  if (!state.catalog) return [];
  const list = state.catalog.projects || [];
  if (state.platform === "all") return list;
  return list.filter((p) => getPlatformBuckets(p).has(state.platform));
}

function renderStoreList() {
  const projects = getFilteredProjects();
  const totalCount = state.catalog?.projects?.length || 0;

  if (state.totalDownloads && state.totalDownloads > 0) {
    const formatted = new Intl.NumberFormat("pt-BR").format(state.totalDownloads);
    els.storeMeta.textContent = `${projects.length} de ${totalCount} · ${formatted} downloads`;
  } else {
    els.storeMeta.textContent = `${projects.length} ${projects.length === 1 ? "app" : "apps"}`;
  }

  if (projects.length === 0) {
    els.list.innerHTML = "";
    els.emptyState.hidden = false;
    return;
  }

  els.emptyState.hidden = true;
  els.list.innerHTML = projects
    .map((p) => {
      const badgeClass = getPlatformBadgeClass(p);
      const platformLabel = getPlatformShortLabel(p);
      const displayTitle = getRowDisplayTitle(p);
      const sizeBit = p.fileSizeLabel ? `<span class="meta-size">${escapeHtml(p.fileSizeLabel)}</span>` : "";
      const downloaderCode = getDownloaderCode(p);
      const codeBit = downloaderCode
        ? `<span class="meta-code">Cód. ${escapeHtml(downloaderCode)}</span>`
        : "";
      const downloadAttr = p.type === "download" && !p.isExternalAction ? ` download="${escapeHtml(p.fileName || "")}"` : "";
      const targetAttr = p.isExternalAction ? ` target="_blank" rel="noopener noreferrer"` : "";
      const actionLabel = p.type === "download" ? "Baixar" : "Abrir";

      return `
        <article class="app-row" data-open-sheet="${escapeHtml(p.slug)}" tabindex="0" role="button" aria-label="Abrir detalhes de ${escapeHtml(p.name)}">
          <div class="app-icon-tile">${renderAppIconMarkup(p)}</div>
          <div class="app-row-body">
            <h3 class="app-row-title">${escapeHtml(displayTitle)}</h3>
            <p class="app-row-desc">${escapeHtml(p.description)}</p>
            <div class="app-row-meta">
              <span class="platform-badge ${badgeClass}">${escapeHtml(platformLabel)}</span>
              <span class="meta-version">v${escapeHtml(p.version)}</span>
              ${sizeBit}${codeBit}
            </div>
          </div>
          <div class="app-row-action">
            <a class="btn-install-pill" href="${escapeHtml(p.url)}" data-track-download="${escapeHtml(p.slug)}"${downloadAttr}${targetAttr} aria-label="${actionLabel} ${escapeHtml(p.name)}">
              ${actionLabel}
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

function openSheet(slug, updateUrl = true) {
  if (!state.catalog) return;
  const project = state.catalog.projects.find((p) => p.slug.toLowerCase() === String(slug).toLowerCase());
  if (!project) return;
  state.activeProject = project;

  const badgeClass = getPlatformBadgeClass(project);
  els.drawerBadges.innerHTML = `
    <span class="platform-badge ${badgeClass}">${escapeHtml(getPlatformShortLabel(project))}</span>
    <span class="badge badge-neutral">${escapeHtml(project.category || "App")}</span>
  `;

  els.drawerIcon.innerHTML = renderAppIconMarkup(project);
  els.drawerTitle.textContent = project.name;
  els.drawerPlatform.textContent = project.platform || "Gratuito";
  els.drawerDesc.textContent = project.longDescription || project.description;

  const specs = [
    { label: "Versão", value: `v${project.version}` },
    { label: "Licença", value: "Gratuito" },
  ];
  if (project.fileSizeLabel) {
    specs.push({ label: "Tamanho", value: project.fileSizeLabel });
  } else if (project.fileExt) {
    specs.push({ label: "Formato", value: project.fileExt.replace(".", "").toUpperCase() });
  }
  els.drawerSpecs.innerHTML = specs
    .map((s) => `<div class="spec-cell"><dt>${escapeHtml(s.label)}</dt><dd>${escapeHtml(s.value)}</dd></div>`)
    .join("");

  // Botão principal de download
  els.drawerPrimaryBtn.href = project.url;
  els.drawerPrimaryBtn.textContent = project.fileName
    ? `Baixar ${project.fileName}`
    : project.type === "download"
      ? "Baixar agora"
      : "Abrir aplicativo";
  if (project.isExternalAction) {
    els.drawerPrimaryBtn.target = "_blank";
    els.drawerPrimaryBtn.rel = "noopener noreferrer";
    els.drawerPrimaryBtn.removeAttribute("download");
  } else if (project.type === "download") {
    els.drawerPrimaryBtn.removeAttribute("target");
    els.drawerPrimaryBtn.setAttribute("download", project.fileName || "");
  }
  els.drawerPrimaryBtn.onclick = () => {
    if (project.type === "download") {
      trackDownloadEvent({
        project_slug: project.slug,
        platform: inferDownloadPlatform(project, project.fileName),
        app_version: project.version,
        file_name: project.fileName || project.slug,
      });
    }
  };

  // Botão página oficial
  if (project.siteUrl) {
    els.drawerSiteBtn.href = project.siteUrl;
    els.drawerSiteBtn.hidden = false;
  } else {
    els.drawerSiteBtn.hidden = true;
  }

  // Código Downloader (JMTV)
  const dlCode = getDownloaderCode(project);
  if (dlCode) {
    els.drawerDownloaderWrap.hidden = false;
    els.drawerDownloaderCode.textContent = dlCode;
  } else {
    els.drawerDownloaderWrap.hidden = true;
  }

  // Downloads extras (ex: portátil)
  if (Array.isArray(project.extraDownloads) && project.extraDownloads.length > 0) {
    els.drawerExtrasWrap.hidden = false;
    els.drawerExtras.innerHTML = project.extraDownloads
      .map(
        (ex, idx) => `
          <a class="extra-download-item" href="${escapeHtml(ex.url)}" target="_blank" rel="noopener noreferrer" data-extra-idx="${idx}">
            <span class="extra-download-info">
              <strong>${escapeHtml(ex.label)}</strong>
              <span>${escapeHtml(ex.fileName || "")}${ex.fileSize ? ` · ${escapeHtml(ex.fileSize)}` : ""}</span>
            </span>
            <span class="extra-download-cta">Baixar</span>
          </a>
        `
      )
      .join("");
    els.drawerExtras.querySelectorAll("[data-extra-idx]").forEach((anchor) => {
      anchor.addEventListener("click", () => {
        const ex = project.extraDownloads[Number(anchor.dataset.extraIdx)];
        if (!ex) return;
        trackDownloadEvent({
          project_slug: project.slug,
          platform: inferDownloadPlatform(project, ex.fileName || ex.label),
          app_version: project.version,
          file_name: ex.fileName || ex.label,
        });
      });
    });
  } else {
    els.drawerExtrasWrap.hidden = true;
  }

  // Instruções
  if (Array.isArray(project.instructions) && project.instructions.length > 0) {
    els.drawerInstructionsWrap.hidden = false;
    els.drawerInstructions.innerHTML = project.instructions.map((step) => `<li>${escapeHtml(step)}</li>`).join("");
  } else {
    els.drawerInstructionsWrap.hidden = true;
  }

  // Tags
  if (Array.isArray(project.tags) && project.tags.length > 0) {
    els.drawerTagsWrap.hidden = false;
    els.drawerTags.innerHTML = project.tags.map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join("");
  } else {
    els.drawerTagsWrap.hidden = true;
  }

  // SAC + GitHub
  els.drawerSacBtn.href = `./sac.html?app=${encodeURIComponent(project.slug)}&v=${encodeURIComponent(project.version)}`;
  if (project.sourceUrl) {
    els.drawerSourceBtn.href = project.sourceUrl;
    els.drawerSourceBtn.hidden = false;
  } else {
    els.drawerSourceBtn.hidden = true;
  }

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set("app", project.slug);
    window.history.replaceState({}, "", url.toString());
  }

  els.drawerBackdrop.hidden = false;
  els.drawer.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => {
    els.drawerBackdrop.classList.add("is-open");
    els.drawer.classList.add("is-open");
    els.drawerClose.focus();
  });
}

function closeSheet() {
  if (!state.activeProject) return;
  state.activeProject = null;
  els.drawerBackdrop.classList.remove("is-open");
  els.drawer.classList.remove("is-open");
  document.body.style.overflow = "";

  const url = new URL(window.location.href);
  if (url.searchParams.has("app")) {
    url.searchParams.delete("app");
    window.history.replaceState({}, "", url.toString());
  }

  setTimeout(() => {
    if (!state.activeProject) {
      els.drawerBackdrop.hidden = true;
      els.drawer.hidden = true;
    }
  }, 220);
}

function bindEvents() {
  els.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  els.shareStoreBtn.addEventListener("click", async () => {
    const shareUrl = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "@jm_dev_projetos — Loja de Apps",
          text: "Confira os apps gratuitos do @jm_dev_projetos (YSP, JMTV e PosterPrintJM)",
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback para copiar link
      }
    }
    copyText(shareUrl, "Link da loja copiado!");
  });

  if (els.copyUrlInAppBtn) {
    els.copyUrlInAppBtn.addEventListener("click", () => {
      copyText(window.location.href, "Link copiado! Cole no Chrome.");
    });
  }

  els.platformTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-platform]");
    if (!btn) return;
    state.platform = btn.dataset.platform;
    els.platformTabs.querySelectorAll(".platform-tab").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderStoreList();
  });

  els.resetFiltersBtn.addEventListener("click", () => {
    state.platform = "all";
    els.platformTabs.querySelectorAll(".platform-tab").forEach((b) => {
      const active = b.dataset.platform === "all";
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderStoreList();
  });

  els.list.addEventListener("click", (e) => {
    const dlLink = e.target.closest("[data-track-download]");
    if (dlLink) {
      e.stopPropagation();
      const slug = dlLink.dataset.trackDownload;
      const project = state.catalog?.projects?.find((p) => p.slug === slug);
      if (project && project.type === "download") {
        trackDownloadEvent({
          project_slug: project.slug,
          platform: inferDownloadPlatform(project, project.fileName),
          app_version: project.version,
          file_name: project.fileName || project.slug,
        });
      }
      return;
    }

    const row = e.target.closest("[data-open-sheet]");
    if (row) {
      openSheet(row.dataset.openSheet);
    }
  });

  els.list.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest("a")) return;
    const row = e.target.closest("[data-open-sheet]");
    if (row) {
      e.preventDefault();
      openSheet(row.dataset.openSheet);
    }
  });

  els.drawerShareBtn.addEventListener("click", () => {
    if (!state.activeProject) return;
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set("app", state.activeProject.slug);
    copyText(url.toString(), `Link de ${state.activeProject.name} copiado!`);
  });

  els.drawerCopyCodeBtn.addEventListener("click", () => {
    const code = els.drawerDownloaderCode.textContent.trim();
    if (code) copyText(code, `Código ${code} copiado!`);
  });

  els.drawerClose.addEventListener("click", closeSheet);
  els.drawerBackdrop.addEventListener("click", closeSheet);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.activeProject) {
      closeSheet();
    }
  });
}

async function loadCatalog() {
  try {
    const res = await fetch("./catalog.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.catalog = await res.json();

    const list = state.catalog.projects || [];
    els.countAll.textContent = list.length;
    els.countAndroid.textContent = list.filter((p) => getPlatformBuckets(p).has("android")).length;
    els.countWindows.textContent = list.filter((p) => getPlatformBuckets(p).has("windows")).length;
    els.countTv.textContent = list.filter((p) => getPlatformBuckets(p).has("tv")).length;

    if (state.catalog.repoUrl) {
      els.repoLink.href = state.catalog.repoUrl;
    }

    if (state.catalog.generatedAt) {
      els.footerUpdated.textContent = `Atualizado em ${formatDate(state.catalog.generatedAt)}`;
    }

    renderStoreList();

    // Deep-link direto para um app (?app=jmtv ou ?app=ysp-android)
    const params = new URLSearchParams(window.location.search);
    const initialApp = params.get("app");
    if (initialApp) {
      openSheet(initialApp, false);
    }
  } catch (err) {
    els.list.innerHTML = "";
    els.emptyState.hidden = false;
    els.emptyStateTitle.textContent = "Não foi possível carregar os apps";
    els.emptyStateText.textContent = `Erro ao ler catalog.json (${err.message}). Execute npm run build ou PREVIA-LOCAL.bat.`;
  }
}

async function loadDownloadTotal() {
  const cacheKey = "devjm_dl_total_v2";
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (cached && Date.now() - cached.at < 300_000) {
      state.totalDownloads = cached.total;
      renderStoreList();
      return;
    }
    const res = await fetch("https://api.github.com/repos/jonasmikea/Projetos_DEV_JM/releases?per_page=30");
    if (!res.ok) return;
    const releases = await res.json();
    let total = 0;
    for (const rel of releases) {
      for (const a of rel.assets || []) total += Number(a.download_count || 0);
    }
    state.totalDownloads = total;
    sessionStorage.setItem(cacheKey, JSON.stringify({ total, at: Date.now() }));
    renderStoreList();
  } catch {
    // Falha silenciosa se offline ou rate-limited
  }
}

initTheme();
detectInAppBrowser();
bindEvents();
loadCatalog();
loadDownloadTotal();
