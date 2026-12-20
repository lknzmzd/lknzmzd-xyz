const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
const statusClass = status=>status.toLowerCase().replace(/\s+/g,"-");
const signalTypeClass = type=>type.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
let activeSignalFilter="all", updates=[], escapeHtml;
export function showArchive(entries, escape) {
  escapeHtml=escape;
  updates=entries;
  renderHomeSignals();
  renderUpdatesPage();
  initSignalFilters();
}
function createSignalCard(signal, compact = false) {
  const tags = Array.isArray(signal.tags) ? signal.tags : [];
  return `
    <article class="signal-card ${compact ? "compact" : ""}" data-signal-type="${signalTypeClass(signal.type)}">
      <div class="signal-topline">
        <span class="signal-id">${escapeHtml(signal.id)}</span>
        <span class="signal-status ${statusClass(signal.status)}">${escapeHtml(signal.status)}</span>
      </div>
      <div class="signal-date"><time datetime="${escapeHtml(signal.date)}">${escapeHtml(signal.date)}</time> · ${escapeHtml(signal.type)} · ${escapeHtml(signal.module)}</div>
      <h3>${escapeHtml(signal.title)}</h3>
      <p>${escapeHtml(signal.summary)}</p>
      <div class="signal-tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
    </article>
  `;
}

function renderHomeSignals() {
  const list = $("#homeSignals");
  if (!list) return;
  list.innerHTML = updates.slice(0, 4).map((signal) => createSignalCard(signal, true)).join("");

}

function renderUpdatesPage() {
  const grid = $("#updatesGrid");
  if (!grid) return;
  const filtered = updates.filter((signal) => activeSignalFilter === "all" || signalTypeClass(signal.type) === activeSignalFilter || (signal.tags || []).some((tag) => signalTypeClass(tag) === activeSignalFilter));
  grid.innerHTML = filtered.map((signal) => createSignalCard(signal)).join("");
  const count = $("#signalsCount");
  if (count) count.textContent = String(filtered.length).padStart(2, "0");

}

function initSignalFilters() {
  const buttons = $$(".signal-filter-btn");
  if (!buttons.length) return;
  buttons.forEach((button) => {
    button.setAttribute("aria-pressed",button.classList.contains("active"));
    button.addEventListener("click", () => {
      activeSignalFilter = button.dataset.signalFilter || "all";
      buttons.forEach((btn) => {
        btn.classList.toggle("active",btn===button);
        btn.setAttribute("aria-pressed",btn===button);
      });
      renderUpdatesPage();
    });
  });
}
