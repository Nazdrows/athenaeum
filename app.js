(() => {
  "use strict";

  const config = window.ATHENAEUM_CONFIG || {};
  const state = { editions: [], filter: "all", query: "", source: "demo" };
  const $ = (selector) => document.querySelector(selector);
  const fmtDate = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" });

  function safeText(value) {
    return String(value || "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    }[char]));
  }

  function dateLabel(value) {
    const parts = value.split("-").map(Number);
    return fmtDate.format(new Date(parts[0], parts[1] - 1, parts[2]));
  }

  function allArticles() {
    return state.editions.flatMap((edition) =>
      edition.articles.map((article) => Object.assign({}, article, {
        issue: edition.issue,
        isDemo: Boolean(edition.isDemo)
      }))
    );
  }

  function currentEdition() {
    return state.editions.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  }

  function imageMarkup(image, className) {
    if (!image || !image.url) return "";
    return '<img class="' + className + '" src="' + safeText(image.url) + '" alt="' +
      safeText(image.alt) + '" loading="lazy" onerror="this.style.opacity=\'0\';this.parentElement.classList.add(\'is-image-unavailable\')">';
  }

  function safeHttps(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? safeText(url.href) : "";
    } catch { return ""; }
  }

  function pictureMarkup(image) {
    const url = safeHttps(image.url);
    const source = safeHttps(image.source);
    if (!url || !source) return "";
    return '<figure>' +
      '<img class="reader__image" src="' + url + '" alt="' + safeText(image.alt) + '" loading="lazy">' +
      '<figcaption class="reader__credit"><a href="' + source + '" target="_blank" rel="noopener noreferrer">' +
      safeText(image.credit) + "</a></figcaption></figure>";
  }

  function demoLabel(isDemo, words) {
    return isDemo ? '<span class="demo-label">' + (words || "Demo") + "</span>" : "";
  }

  function storyCard(article, kind) {
    return '<article class="story-card story-card--' + kind + '">' +
      imageMarkup(article.image, "story-card__image") +
      '<div class="story-card__scrim"></div>' +
      '<div class="story-card__content story-card__content--' + kind + '">' +
        '<p class="eyebrow">' + safeText(article.section) + demoLabel(article.isDemo) + "</p>" +
        '<h2 class="story-card__title">' + safeText(article.title) + "</h2>" +
        '<p class="story-card__subtitle">' + safeText(article.subtitle) + "</p>" +
        '<p class="story-card__meta">' + safeText(article.readTime) + " de lectura · " + dateLabel(article.published) + "</p>" +
        '<button class="story-card__button" type="button" data-open="' + safeText(article.id) + '">Leer artículo</button>' +
      "</div></article>";
  }

  function renderCover() {
    const edition = currentEdition();
    if (!edition || edition.articles.length < 3) return;
    const lead = edition.articles[0];
    const rest = edition.articles.slice(1);
    $("#edition-date").textContent = dateLabel(edition.date);
    $("#issue-number").textContent = "N.º " + String(edition.issue).padStart(3, "0");
    $("#edition-note").textContent = edition.isDemo
      ? "Edición de demostración · La integración con el archivo diario todavía no está activa."
      : "Edición archivada con fuentes, bibliografía y preguntas opcionales.";
    $("#lead-story").innerHTML = storyCard(Object.assign({}, lead, { isDemo: edition.isDemo }), "lead");
    $("#secondary-stories").innerHTML = rest.map((article) =>
      storyCard(Object.assign({}, article, { isDemo: edition.isDemo }), "secondary")
    ).join("");
  }

  function renderEditionSelect() {
    const options = state.editions.slice().sort((a, b) => b.date.localeCompare(a.date)).map((edition) =>
      '<option value="' + edition.date + '">' + dateLabel(edition.date) + (edition.isDemo ? " · demo" : "") + "</option>"
    ).join("");
    $("#edition-select").innerHTML = '<option value="all">Todas las ediciones</option>' + options;
  }

  function getFilteredArticles() {
    const selectedDate = $("#edition-select").value;
    const needle = state.query.toLocaleLowerCase("es-MX").trim();
    return allArticles().filter((article) => {
      const seriesMatch = state.filter === "all" || article.series === state.filter;
      const dateMatch = selectedDate === "all" || article.published === selectedDate;
      const haystack = [article.title, article.subtitle, article.excerpt, article.section]
        .concat(article.tags || []).join(" ").toLocaleLowerCase("es-MX");
      return seriesMatch && dateMatch && (!needle || haystack.includes(needle));
    }).sort((a, b) => b.published.localeCompare(a.published) || a.section.localeCompare(b.section));
  }

  function renderArchive() {
    const results = getFilteredArticles();
    $("#result-count").textContent = results.length + " " + (results.length === 1 ? "lectura encontrada" : "lecturas encontradas");
    $("#archive-list").innerHTML = results.length ? results.map((article) =>
      '<article class="archive-item">' +
        '<time class="archive-item__date" datetime="' + article.published + '">' + dateLabel(article.published) + "</time>" +
        "<div>" +
          '<p class="archive-item__section">' + safeText(article.section) + demoLabel(article.isDemo) + "</p>" +
          '<h2 class="archive-item__title">' + safeText(article.title) + "</h2>" +
        "</div>" +
        '<button class="archive-item__open" type="button" data-open="' + safeText(article.id) + '">Abrir</button>' +
      "</article>"
    ).join("") : '<p class="empty-state">No hubo coincidencias. Prueba otra palabra o cambia el filtro.</p>';
  }

  function findArticle(id) {
    return allArticles().find((article) => article.id === id);
  }

  function renderReader(article) {
    if (!article) return;
    const pictures = Array.isArray(article.images) ? article.images : (article.image ? [article.image] : []);
    const paragraphs = article.body || [];
    const body = paragraphs.map((paragraph, index) => {
      const imageIndex = Math.floor((index + 1) * pictures.length / Math.max(paragraphs.length, 1));
      const previous = Math.floor(index * pictures.length / Math.max(paragraphs.length, 1));
      return "<p>" + safeText(paragraph) + "</p>" + pictures.slice(previous, imageIndex).map(pictureMarkup).join("");
    }).join("");
    const sources = (article.citations || []).map((citation) => {
      if (typeof citation === "string") return "<li>" + safeText(citation) + "</li>";
      const url = safeHttps(citation.url);
      return "<li>" + (url ? '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + safeText(citation.text) + "</a>" : safeText(citation.text)) + "</li>";
    }).join("");
    const questions = (article.questions || []).map((item) =>
      '<details class="question"><summary>' + safeText(item.question) + "</summary><p>" + safeText(item.answer) + "</p></details>"
    ).join("");
    $("#reader-content").innerHTML =
      '<p class="reader__series">' + safeText(article.section) + demoLabel(article.isDemo, "Contenido demo") + "</p>" +
      '<h1 class="reader__title" id="reader-title">' + safeText(article.title) + "</h1>" +
      '<p class="reader__subtitle">' + safeText(article.subtitle) + "</p>" +
      '<p class="reader__meta">' + dateLabel(article.published) + " · " + safeText(article.readTime) + " de lectura</p>" +
      '<div class="reader__body">' + body + "</div>" +
      '<section aria-labelledby="biblio-heading"><h2 id="biblio-heading">Bibliografía y fuentes</h2><ul class="reader__bibliography">' + sources + "</ul></section>" +
      '<section aria-labelledby="questions-heading"><h2 id="questions-heading">Tres preguntas opcionales</h2><div class="questions">' + questions + "</div></section>";
    const reader = $("#reader");
    if (typeof reader.showModal === "function") reader.showModal();
    else reader.setAttribute("open", "");
    $("#reader-close").focus();
  }

  function attachListeners() {
    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-open]");
      if (trigger) renderReader(findArticle(trigger.dataset.open));
    });
    $("#reader-close").addEventListener("click", () => $("#reader").close());
    $("#reader").addEventListener("click", (event) => {
      if (event.target === $("#reader")) $("#reader").close();
    });
    $("#archive-search").addEventListener("input", (event) => {
      state.query = event.target.value;
      renderArchive();
    });
    $("#edition-select").addEventListener("change", renderArchive);
    document.querySelectorAll(".filter-chip").forEach((button) => {
      button.addEventListener("click", () => {
        state.filter = button.dataset.filter;
        document.querySelectorAll(".filter-chip").forEach((chip) =>
          chip.classList.toggle("is-active", chip === button)
        );
        renderArchive();
      });
    });
    $("#theme-toggle").addEventListener("click", () => {
      document.body.classList.toggle("is-dark");
      const dark = document.body.classList.contains("is-dark");
      localStorage.setItem("athenaeum-theme", dark ? "dark" : "light");
      $("#theme-toggle").setAttribute("aria-label", dark ? "Activar modo claro" : "Activar modo oscuro");
    });
    $("#font-size-toggle").addEventListener("click", () => {
      document.body.classList.toggle("font-large");
      localStorage.setItem("athenaeum-font", document.body.classList.contains("font-large") ? "large" : "normal");
    });
  }

  function useFeed(payload, source) {
    if (!payload || !Array.isArray(payload.editions) || !payload.editions.length) return false;
    state.editions = payload.editions;
    state.source = source;
    $("#feed-status").textContent = source === "live" ? "Archivo actualizado desde Google Drive"
      : source === "github" ? "Archivo de Athenaeum en GitHub" : "Archivo local de demostración";
    renderCover();
    renderEditionSelect();
    renderArchive();
    return true;
  }

  function loadRemoteFeed() {
    const url = String(config.feedUrl || "").trim();
    if (!url) return;
    const callbackName = "athenaeumFeed" + Date.now();
    const script = document.createElement("script");
    const timeout = window.setTimeout(() => {
      script.remove();
      delete window[callbackName];
    }, Number(config.feedTimeoutMs) || 8500);
    window[callbackName] = (payload) => {
      window.clearTimeout(timeout);
      script.remove();
      delete window[callbackName];
      useFeed(payload, "live");
    };
    const separator = url.includes("?") ? "&" : "?";
    script.src = url + separator + "callback=" + encodeURIComponent(callbackName);
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    };
    document.head.appendChild(script);
  }

  async function start() {
    const rememberedTheme = localStorage.getItem("athenaeum-theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.body.classList.toggle("is-dark", rememberedTheme ? rememberedTheme === "dark" : prefersDark);
    document.body.classList.toggle("font-large", localStorage.getItem("athenaeum-font") === "large");
    attachListeners();
    try {
      const response = await fetch("demo-editions.json", { cache: "no-store" });
      const payload = await response.json();
      useFeed(payload, payload.source === "github" ? "github" : "demo");
      loadRemoteFeed();
    } catch {
      $("#edition-note").textContent = "No se pudo cargar el archivo de demostración.";
    }
  }

  start();
})();
