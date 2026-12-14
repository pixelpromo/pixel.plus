(() => {
  "use strict";

  const data = window.PIXEL_DATA;
  if (!data || !Array.isArray(data.products)) return;

  const grid = document.getElementById("product-grid");
  if (!grid) return;

  const { companies, products } = data;
  const totalSlots = Number.isFinite(data.totalSlots) ? data.totalSlots : products.length;
  const slotCount = Math.max(totalSlots, products.length);

  const escapeHTML = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (character) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[character];
    });

  const pad = (value) => String(value).padStart(2, "0");

  function plural(number, one, few, many) {
    const lastTwo = number % 100;
    const lastOne = number % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return many;
    if (lastOne === 1) return one;
    if (lastOne >= 2 && lastOne <= 4) return few;
    return many;
  }

  function safeUrl(value) {
    if (!value) return null;
    const url = String(value).trim();
    if (!url) return null;
    if (/^(https?:\/\/|mailto:)/i.test(url)) return url;
    if (url.startsWith("/") || url.startsWith("./") || url.startsWith("#")) return url;
    return null;
  }

  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let value = seed;
    return function random() {
      value |= 0;
      value = (value + 0x6d2b79f5) | 0;
      let result = Math.imul(value ^ (value >>> 15), 1 | value);
      result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function identiconHTML(seed, accentRgb) {
    const random = mulberry32(hashString(String(seed)));
    const size = 5;
    let markup = `<span class="identicon" style="--accent-rgb:${accentRgb}" aria-hidden="true">`;

    for (let row = 0; row < size; row += 1) {
      const cells = [];
      for (let column = 0; column < 3; column += 1) {
        cells.push(random() > 0.48);
      }
      cells[1] = true;
      const mirrored = [cells[0], cells[1], cells[2], cells[1], cells[0]];
      for (let column = 0; column < size; column += 1) {
        const opacity = mirrored[column] ? (0.42 + random() * 0.58).toFixed(2) : "0";
        markup += `<span style="--o:${opacity}"></span>`;
      }
    }

    return `${markup}</span>`;
  }

  function logoMarkup(product) {
    if (product.logo) {
      return `<img src="${escapeHTML(product.logo)}" alt="" width="44" height="44" loading="lazy">`;
    }
    const company = companies[product.company];
    return identiconHTML(product.id, company.accentRgb);
  }

  function productNameMarkup(product) {
    const parts = product.name.trim().split(/\s+/);
    if (parts.length < 2) return escapeHTML(product.name);
    return `<span class="product-name-line">${escapeHTML(parts[0])}</span><span class="product-name-line">${escapeHTML(parts.slice(1).join(" "))}</span>`;
  }

  function linkLabel(url) {
    try {
      return new URL(url, window.location.href).hostname.replace(/^www\./i, "");
    } catch (error) {
      return String(url).replace(/^https?:\/\//i, "").replace(/\/$/, "");
    }
  }

  function statusMarkup(product, className = "status") {
    const tone = product.status === "Работает" ? "working" : "development";
    return `<span class="${className} status--${tone}"><i class="status-dot" aria-hidden="true"></i>${escapeHTML(product.status)}</span>`;
  }

  function productCard(product, index) {
    const company = companies[product.company];
    if (!company) return "";

    const url = safeUrl(product.url);
    const external = url ? /^https?:\/\//i.test(url) : false;
    const linkAttrs = url
      ? `href="${escapeHTML(url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}`
      : "";
    const logoTitle = product.logoNote ? ` title="${escapeHTML(product.logoNote)}"` : "";
    const siteLabel = url ? linkLabel(url) : "";
    const frontLink = url
      ? `<a class="open-hint" ${linkAttrs} aria-label="Сайт «${escapeHTML(product.name)}»">${escapeHTML(siteLabel)} <span aria-hidden="true">↗</span></a>`
      : "";
    const overlayLink = url
      ? `<a class="open-hint" ${linkAttrs} aria-label="Сайт «${escapeHTML(product.name)}»">${escapeHTML(siteLabel)} <span aria-hidden="true">↗</span></a>`
      : "";
    const description = Array.isArray(product.description) && product.description.length
      ? product.description
      : [product.summary];
    const descriptionMarkup = description
      .map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`)
      .join("");
    const quoteMarkup = product.quote
      ? `<blockquote class="expanded-quote">${escapeHTML(product.quote)}</blockquote>`
      : "";

    return `
      <li class="product-item">
        <article class="product-card" style="--accent:${company.accent};--accent-rgb:${company.accentRgb};--accent-ink:${company.accentInk}" tabindex="0" aria-expanded="false">
          <div class="card-top">
            <span class="company">
              <i class="company-dot" aria-hidden="true"></i>
              от ${escapeHTML(company.name)}
            </span>
            <span class="card-index">${pad(index + 1)}</span>
          </div>
          <div class="card-main">
            <div class="card-logo"${logoTitle}>${logoMarkup(product)}</div>
            <h2 class="product-name" aria-label="${escapeHTML(product.name)}">${productNameMarkup(product)}</h2>
          </div>
          <p class="product-summary">${escapeHTML(product.summary)}</p>
          <div class="card-bottom">
            ${statusMarkup(product)}
            ${frontLink}
          </div>
          <div class="card-expanded" aria-hidden="true">
            <div class="card-top">
              <span class="company">
                <i class="company-dot" aria-hidden="true"></i>
                от ${escapeHTML(company.name)}
              </span>
              <span class="card-index">${pad(index + 1)}</span>
            </div>
            <div class="expanded-head">
              <div class="card-logo expanded-logo"${logoTitle}>${logoMarkup(product)}</div>
              <div class="expanded-heading">
                <div class="expanded-name">${productNameMarkup(product)}</div>
                ${statusMarkup(product, "expanded-status")}
              </div>
            </div>
            <div class="expanded-body">
              ${descriptionMarkup}
              ${quoteMarkup}
            </div>
            ${overlayLink ? `<div class="expanded-footer">${overlayLink}</div>` : ""}
          </div>
        </article>
      </li>
    `;
  }

  function slotCard(index) {
    return `
      <li class="product-item slot-item" aria-hidden="true">
        <div class="product-card product-card--slot">
          <div class="card-top">
            <span class="slot-label">свободный слот</span>
            <span class="card-index">${pad(index + 1)}</span>
          </div>
          <div class="slot-body">
            <span class="slot-mark" aria-hidden="true">+</span>
            <span class="slot-caption">Скоро</span>
          </div>
        </div>
      </li>
    `;
  }

  function fitPlaceholders() {
    const slots = Array.from(grid.querySelectorAll(".slot-item"));
    slots.forEach((slot) => slot.classList.remove("is-hidden"));
    let visible = slots.length;
    while (visible > 0 && document.documentElement.scrollHeight > window.innerHeight) {
      visible -= 1;
      slots[visible].classList.add("is-hidden");
    }
  }

  const realCards = products.map((product, index) => productCard(product, index)).join("");
  const freeSlots = Math.max(0, slotCount - products.length);
  const placeholders = Array.from({ length: freeSlots }, (_, index) =>
    slotCard(products.length + index)
  ).join("");

  grid.innerHTML = realCards + placeholders;
  fitPlaceholders();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitPlaceholders);
  }
  window.addEventListener("load", fitPlaceholders, { once: true });

  function updateExpansion(card) {
    if (card.classList.contains("product-card--slot")) return;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
    const cards = Array.from(grid.querySelectorAll(".product-card"));
    const index = cards.indexOf(card);
    if (index < 0) return;

    const rows = Math.ceil(cards.length / columns);
    const column = index % columns;
    const row = Math.floor(index / columns);
    const singleColumn = columns === 1;
    const expandLeft = !singleColumn && column === columns - 1;
    const expandUp = !singleColumn && rows > 1 && row === rows - 1;

    card.classList.toggle("expand-single", singleColumn);
    card.classList.toggle("expand-left", expandLeft);
    card.classList.toggle("expand-up", expandUp);

    const rect = card.getBoundingClientRect();
    const style = getComputedStyle(grid);
    const columnGap = parseFloat(style.columnGap) || 16;
    const rowGap = parseFloat(style.rowGap) || columnGap;
    let width = rect.width * 2 + columnGap;
    let height = rect.height * 2 + rowGap;

    if (!singleColumn) {
      if (expandLeft) {
        const previous = cards[index - 1];
        if (previous) width = rect.right - previous.getBoundingClientRect().left;
      } else {
        const next = cards[index + 1];
        if (next && Math.floor((index + 1) / columns) === row) {
          width = next.getBoundingClientRect().right - rect.left;
        }
      }

      if (expandUp) {
        const start = Math.max(0, (row - 1) * columns);
        const previousRow = cards.slice(start, start + columns);
        if (previousRow.length) {
          height = rect.bottom - Math.min(...previousRow.map((item) => item.getBoundingClientRect().top));
        }
      } else {
        const start = (row + 1) * columns;
        const nextRow = cards.slice(start, start + columns);
        if (nextRow.length) {
          height = Math.max(...nextRow.map((item) => item.getBoundingClientRect().bottom)) - rect.top;
        }
      }
    }

    card.style.setProperty("--expand-width", `${width}px`);
    card.style.setProperty("--expand-height", `${height}px`);
  }

  let activeCard = null;

  function closeExpanded() {
    if (!activeCard) return;
    const overlay = activeCard.querySelector(".card-expanded");
    activeCard.classList.remove("is-expanded");
    activeCard.setAttribute("aria-expanded", "false");
    if (overlay) overlay.setAttribute("aria-hidden", "true");
    activeCard = null;
  }

  function toggleExpanded(card) {
    if (activeCard === card) {
      closeExpanded();
      return;
    }
    closeExpanded();
    updateExpansion(card);
    activeCard = card;
    card.classList.add("is-expanded");
    card.setAttribute("aria-expanded", "true");
    const overlay = card.querySelector(".card-expanded");
    if (overlay) overlay.setAttribute("aria-hidden", "false");
  }

  function bindExpansion() {
    grid.addEventListener("click", (event) => {
      const card = event.target.closest(".product-card");
      if (!card || card.classList.contains("product-card--slot")) return;
      if (event.target.closest("a")) return;
      toggleExpanded(card);
    });

    grid.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest(".product-card");
      if (!card || card.classList.contains("product-card--slot") || event.target !== card) return;
      event.preventDefault();
      toggleExpanded(card);
    });

    document.addEventListener("click", (event) => {
      if (!activeCard) return;
      if (activeCard.contains(event.target)) return;
      closeExpanded();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeExpanded();
    });
  }

  bindExpansion();

  let resizeTimer = null;
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        grid.querySelectorAll(".product-card").forEach((card) => {
          card.classList.remove("expand-left", "expand-up", "expand-single");
          card.style.removeProperty("--expand-width");
          card.style.removeProperty("--expand-height");
        });
        fitPlaceholders();
        if (activeCard) updateExpansion(activeCard);
      }, 150);
    },
    { passive: true }
  );

  const note = document.getElementById("slots-note");
  if (note) {
    const freeText = freeSlots
      ? `${freeSlots} ${plural(freeSlots, "свободный слот", "свободных слота", "свободных слотов")}`
      : "свободных слотов нет";
    note.textContent = `Всего ${slotCount} ${plural(
      slotCount,
      "слот",
      "слота",
      "слотов"
    )}: ${products.length} ${plural(products.length, "продукт", "продукта", "продуктов")} и ${freeText}.`;
  }
})();
