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
    // Never block or delay the actual file download
  }
}

function inferDownloadPlatform(project, fileName) {
  const lower = String(fileName || project.fileName || "").toLowerCase();
  if (lower.endsWith(".apk")) return "Android (APK)";
  if (lower.endsWith(".exe") && lower.includes("portable")) return "Windows (Portátil)";
  if (lower.endsWith(".exe")) return "Windows (Instalador)";
  return project.platform || "Outro";
}

const state = {
  catalog: null,
  type: "all",
  category: "all",
  search: "",
  sort: "featured",
  activeProject: null,
  totalDownloads: null,
};

const els = {
  grid: document.getElementById("catalogGrid"),
  emptyState: document.getElementById("emptyState"),
  emptyStateText: document.getElementById("emptyStateText"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  searchInput: document.getElementById("searchInput"),
  typeTabs: document.getElementById("typeTabs"),
  categoryPills: document.getElementById("categoryPills"),
  sortSelect: document.getElementById("sortSelect"),
  catalogMeta: document.getElementById("catalogMeta"),
  footerUpdated: document.getElementById("footerUpdated"),
  repoLink: document.getElementById("repoLink"),
  themeToggle: document.getElementById("themeToggle"),
  countAll: document.getElementById("countAll"),
  countWeb: document.getElementById("countWeb"),
  countDownload: document.getElementById("countDownload"),
  countExternal: document.getElementById("countExternal"),
  drawerBackdrop: document.getElementById("drawerBackdrop"),
  drawer: document.getElementById("projectDrawer"),
  drawerClose: document.getElementById("drawerClose"),
  drawerBadges: document.getElementById("drawerBadges"),
  drawerPreview: document.getElementById("drawerPreview"),
  drawerTitle: document.getElementById("drawerTitle"),
  drawerDesc: document.getElementById("drawerDesc"),
  drawerSpecs: document.getElementById("drawerSpecs"),
  drawerExtrasWrap: document.getElementById("drawerExtrasWrap"),
  drawerExtras: document.getElementById("drawerExtras"),
  drawerInstructionsWrap: document.getElementById("drawerInstructionsWrap"),
  drawerInstructions: document.getElementById("drawerInstructions"),
  drawerTagsWrap: document.getElementById("drawerTagsWrap"),
  drawerTags: document.getElementById("drawerTags"),
  drawerPrimaryBtn: document.getElementById("drawerPrimaryBtn"),
  drawerSiteBtn: document.getElementById("drawerSiteBtn"),
  drawerSourceBtn: document.getElementById("drawerSourceBtn"),
};

const ICONS = {
  image: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
  frame: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="10" rx="1"/></svg>`,
  search: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6"/></svg>`,
  download: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>`,
  tv: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="13" rx="2"/><path d="m17 2-5 4-5-4"/></svg>`,
  terminal: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m4 17 6-6-6-6"/><path d="M12 19h8"/></svg>`,
  globe: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/></svg>`,
  grid: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
};

const ACTION_ICONS = {
  web: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`,
  download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>`,
  external: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`,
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
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function getTypeInfo(project) {
  if (project.type === "download") {
    const ext = project.fileExt ? ` · ${project.fileExt.replace(".", "").toUpperCase()}` : "";
    return {
      label: `Download${ext}`,
      badgeClass: "badge-download",
      cta: "Baixar",
      icon: ACTION_ICONS.download,
    };
  }
  if (project.type === "external") {
    return {
      label: "Link Externo",
      badgeClass: "badge-external",
      cta: "Acessar",
      icon: ACTION_ICONS.external,
    };
  }
  return {
    label: "Web App",
    badgeClass: "badge-web",
    cta: "Abrir App",
    icon: ACTION_ICONS.web,
  };
}

function renderArtwork(project) {
  if (project.cover) {
    return `<img src="./${escapeHtml(project.cover)}" alt="Prévia de ${escapeHtml(project.name)}" loading="lazy" />`;
  }
  const svg = ICONS[project.icon] || ICONS.grid;
  return `
    <div class="card-artwork">
      <div class="card-artwork-icon">${svg}</div>
    </div>
  `;
}

function initTheme() {
  const saved = localStorage.getItem("devjm-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.dataset.theme = theme;

  els.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("devjm-theme", next);
  });
}

function buildCategories(projects) {
  const categories = Array.from(new Set(projects.map((p) => p.category).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );
  if (categories.length <= 1) {
    els.categoryPills.innerHTML = "";
    return;
  }

  const allBtn = `<button class="pill-btn ${state.category === "all" ? "is-active" : ""}" type="button" data-category="all">Todas</button>`;
  const items = categories
    .map(
      (cat) =>
        `<button class="pill-btn ${state.category === cat ? "is-active" : ""}" type="button" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    )
    .join("");
  els.categoryPills.innerHTML = allBtn + items;
}

function getFilteredProjects() {
  if (!state.catalog) return [];
  const q = state.search.trim().toLowerCase();

  let list = state.catalog.projects.filter((project) => {
    if (state.type !== "all" && project.type !== state.type) return false;
    if (state.category !== "all" && project.category !== state.category) return false;
    if (!q) return true;
    const haystack = [
      project.name,
      project.description,
      project.category,
      project.platform,
      project.slug,
      ...(project.tags || []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  if (state.sort === "name") {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  } else if (state.sort === "recent") {
    list = [...list].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  } else {
    list = [...list].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.name.localeCompare(b.name, "pt-BR");
    });
  }

  return list;
}

function renderCatalog() {
  const projects = getFilteredProjects();
  const total = state.catalog ? state.catalog.projects.length : 0;

  const dlPart =
    typeof state.totalDownloads === "number" && state.totalDownloads > 0
      ? ` · ${state.totalDownloads.toLocaleString("pt-BR")} downloads`
      : "";
  els.catalogMeta.textContent =
    (projects.length === total
      ? `${total} ${total === 1 ? "projeto publicado" : "projetos publicados"}`
      : `Exibindo ${projects.length} de ${total}`) + dlPart;

  if (projects.length === 0) {
    els.grid.innerHTML = "";
    els.emptyState.hidden = false;
    els.emptyStateText.textContent =
      total === 0
        ? "Adicione seu primeiro mini projeto na pasta projetos/ usando NOVO-PROJETO.bat."
        : "Tente outro termo de busca ou remova os filtros aplicados.";
    return;
  }

  els.emptyState.hidden = true;
  els.grid.innerHTML = projects
    .map((project) => {
      const info = getTypeInfo(project);
      const href = project.isExternalAction ? project.url : `./${project.url}`;
      const actionAttrs =
        project.type === "download"
          ? project.isExternalAction
            ? `target="_blank" rel="noopener noreferrer"`
            : `download="${escapeHtml(project.fileName || "")}"`
          : project.type === "external"
            ? `target="_blank" rel="noopener noreferrer"`
            : "";

      const specs = [
        `v${escapeHtml(project.version)}`,
        escapeHtml(project.platform),
        project.fileSizeLabel ? escapeHtml(project.fileSizeLabel) : null,
      ]
        .filter(Boolean)
        .join(` <span class="spec-dot" aria-hidden="true">·</span> `);

      return `
        <article class="project-card" data-slug="${escapeHtml(project.slug)}">
          <div class="card-visual" data-open-drawer="${escapeHtml(project.slug)}" role="button" tabindex="0" aria-label="Ver detalhes de ${escapeHtml(project.name)}">
            ${renderArtwork(project)}
            <div class="card-visual-badges">
              <span class="badge ${info.badgeClass}">${escapeHtml(info.label)}</span>
              ${project.featured ? `<span class="badge badge-featured">Destaque</span>` : ""}
            </div>
          </div>
          <div class="card-body">
            <div class="card-head">
              <h2 class="card-title">
                <button type="button" data-open-drawer="${escapeHtml(project.slug)}">${escapeHtml(project.name)}</button>
              </h2>
              <span class="card-category">${escapeHtml(project.category)}</span>
            </div>
            <p class="card-desc">${escapeHtml(project.description)}</p>
            <div class="card-specs">${specs}</div>
            <div class="card-actions">
              <a class="btn btn-primary" href="${escapeHtml(href)}" ${actionAttrs} ${
                project.type === "download"
                  ? `data-track-dl="${escapeHtml(project.slug)}" data-track-file="${escapeHtml(project.fileName || "")}"`
                  : ""
              }>
                ${info.icon}
                <span>${escapeHtml(info.cta)}</span>
              </a>
              <button class="btn btn-secondary" type="button" data-open-drawer="${escapeHtml(project.slug)}">Detalhes</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function openDrawer(slug) {
  if (!state.catalog) return;
  const project = state.catalog.projects.find((p) => p.slug === slug);
  if (!project) return;
  state.activeProject = project;

  const info = getTypeInfo(project);
  els.drawerBadges.innerHTML = `
    <span class="badge ${info.badgeClass}">${escapeHtml(info.label)}</span>
    ${project.featured ? `<span class="badge badge-featured">Destaque</span>` : ""}
  `;
  els.drawerPreview.innerHTML = renderArtwork(project);
  els.drawerTitle.textContent = project.name;
  els.drawerDesc.textContent = project.longDescription || project.description;

  const specItems = [
    ["Versão", `v${project.version}`],
    ["Plataforma", project.platform],
    ["Categoria", project.category],
    ["Atualizado", formatDate(project.updatedAt)],
  ];
  if (project.fileName) specItems.push(["Arquivo", project.fileName]);
  if (project.fileSizeLabel) specItems.push(["Tamanho", project.fileSizeLabel]);

  els.drawerSpecs.innerHTML = specItems
    .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
    .join("");

  if (project.extraDownloads && project.extraDownloads.length > 0) {
    els.drawerExtrasWrap.hidden = false;
    els.drawerExtras.innerHTML = project.extraDownloads
      .map(
        (item) => `
          <a class="extra-download-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" data-track-dl="${escapeHtml(project.slug)}" data-track-file="${escapeHtml(item.fileName || item.label)}">
            <span>${escapeHtml(item.label)}</span>
            <span class="extra-download-meta">${escapeHtml(item.fileSize || item.fileName || "Baixar")}</span>
          </a>
        `
      )
      .join("");
  } else {
    els.drawerExtrasWrap.hidden = true;
    els.drawerExtras.innerHTML = "";
  }

  if (project.instructions && project.instructions.length > 0) {
    els.drawerInstructionsWrap.hidden = false;
    els.drawerInstructions.innerHTML = project.instructions.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  } else {
    els.drawerInstructionsWrap.hidden = true;
  }

  if (project.tags && project.tags.length > 0) {
    els.drawerTagsWrap.hidden = false;
    els.drawerTags.innerHTML = project.tags.map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join("");
  } else {
    els.drawerTagsWrap.hidden = true;
  }

  const href = project.isExternalAction ? project.url : `./${project.url}`;
  els.drawerPrimaryBtn.href = href;
  els.drawerPrimaryBtn.innerHTML = `${info.icon}<span>${escapeHtml(info.cta)}</span>`;
  els.drawerPrimaryBtn.removeAttribute("download");
  els.drawerPrimaryBtn.removeAttribute("target");
  els.drawerPrimaryBtn.removeAttribute("rel");

  if (project.type === "download" && !project.isExternalAction && project.fileName) {
    els.drawerPrimaryBtn.setAttribute("download", project.fileName);
  } else if (project.isExternalAction || project.type === "external") {
    els.drawerPrimaryBtn.setAttribute("target", "_blank");
    els.drawerPrimaryBtn.setAttribute("rel", "noopener noreferrer");
  }

  if (project.siteUrl) {
    els.drawerSiteBtn.hidden = false;
    els.drawerSiteBtn.href = project.siteUrl;
  } else {
    els.drawerSiteBtn.hidden = true;
  }

  if (project.sourceUrl) {
    els.drawerSourceBtn.hidden = false;
    els.drawerSourceBtn.href = project.sourceUrl;
  } else {
    els.drawerSourceBtn.hidden = true;
  }

  els.drawerBackdrop.hidden = false;
  els.drawer.hidden = false;
  document.body.style.overflow = "hidden";
  els.drawerClose.focus();
}

function closeDrawer() {
  state.activeProject = null;
  els.drawerBackdrop.hidden = true;
  els.drawer.hidden = true;
  document.body.style.overflow = "";
}

function bindEvents() {
  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCatalog();
  });

  els.typeTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-type]");
    if (!btn) return;
    state.type = btn.dataset.type;
    for (const tab of els.typeTabs.querySelectorAll(".tab-btn")) {
      const active = tab === btn;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    }
    renderCatalog();
  });

  els.categoryPills.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.category = btn.dataset.category;
    for (const pill of els.categoryPills.querySelectorAll(".pill-btn")) {
      pill.classList.toggle("is-active", pill === btn);
    }
    renderCatalog();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  els.resetFiltersBtn.addEventListener("click", () => {
    state.type = "all";
    state.category = "all";
    state.search = "";
    state.sort = "featured";
    els.searchInput.value = "";
    els.sortSelect.value = "featured";
    for (const tab of els.typeTabs.querySelectorAll(".tab-btn")) {
      const active = tab.dataset.type === "all";
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    }
    if (state.catalog) buildCategories(state.catalog.projects);
    renderCatalog();
  });

  els.grid.addEventListener("click", (e) => {
    const dlLink = e.target.closest("[data-track-dl]");
    if (dlLink && state.catalog) {
      const proj = state.catalog.projects.find((p) => p.slug === dlLink.dataset.trackDl);
      if (proj) {
        const fname = dlLink.dataset.trackFile || proj.fileName || proj.slug;
        trackDownloadEvent({
          project_slug: proj.slug,
          platform: inferDownloadPlatform(proj, fname),
          app_version: proj.version,
          file_name: fname,
          source: "site-loja",
        });
      }
      return;
    }
    const trigger = e.target.closest("[data-open-drawer]");
    if (trigger) openDrawer(trigger.dataset.openDrawer);
  });

  els.drawerPrimaryBtn.addEventListener("click", () => {
    const proj = state.activeProject;
    if (proj && proj.type === "download") {
      trackDownloadEvent({
        project_slug: proj.slug,
        platform: inferDownloadPlatform(proj, proj.fileName),
        app_version: proj.version,
        file_name: proj.fileName || proj.slug,
        source: "site-loja",
      });
    }
  });

  els.drawerExtras.addEventListener("click", (e) => {
    const dlLink = e.target.closest("[data-track-dl]");
    const proj = state.activeProject;
    if (dlLink && proj) {
      const fname = dlLink.dataset.trackFile || proj.fileName || proj.slug;
      trackDownloadEvent({
        project_slug: proj.slug,
        platform: inferDownloadPlatform(proj, fname),
        app_version: proj.version,
        file_name: fname,
        source: "site-loja",
      });
    }
  });

  els.grid.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const trigger = e.target.closest("[data-open-drawer]");
    if (trigger && trigger.tagName !== "BUTTON") {
      e.preventDefault();
      openDrawer(trigger.dataset.openDrawer);
    }
  });

  els.drawerClose.addEventListener("click", closeDrawer);
  els.drawerBackdrop.addEventListener("click", closeDrawer);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.activeProject) {
      closeDrawer();
      return;
    }
    if (e.key === "/" && document.activeElement !== els.searchInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        els.searchInput.focus();
      }
    }
  });
}

async function loadCatalog() {
  try {
    const res = await fetch("./catalog.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.catalog = await res.json();

    els.countAll.textContent = state.catalog.counts?.total ?? state.catalog.projects.length;
    els.countWeb.textContent = state.catalog.counts?.web ?? 0;
    els.countDownload.textContent = state.catalog.counts?.download ?? 0;
    els.countExternal.textContent = state.catalog.counts?.external ?? 0;

    if (state.catalog.repoUrl) {
      els.repoLink.href = state.catalog.repoUrl;
      els.repoLink.hidden = false;
    }

    if (state.catalog.generatedAt) {
      els.footerUpdated.textContent = `Catálogo atualizado em ${formatDate(state.catalog.generatedAt)}`;
    }

    buildCategories(state.catalog.projects);
    renderCatalog();
  } catch (err) {
    els.grid.innerHTML = "";
    els.emptyState.hidden = false;
    els.emptyStateText.textContent = `Não foi possível carregar o catálogo (${err.message}). Execute PREVIA-LOCAL.bat ou npm run build.`;
  }
}

async function loadDownloadTotal() {
  const cacheKey = "devjm_dl_total_v1";
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (cached && Date.now() - cached.at < 300_000) {
      state.totalDownloads = cached.total;
      renderCatalog();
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
    renderCatalog();
  } catch {
    // Discreet counter fails silently if offline or rate-limited
  }
}

initTheme();
bindEvents();
loadCatalog();
loadDownloadTotal();
