import { requireAuth, clearToken } from "./auth.js";

const API = `${window.location.origin}/api`;
const token = localStorage.getItem("planora_token");

if (!token) {
  window.location.href = "/";
}

const headers = {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${token}`
};

// ─── Sidebar toggle ────────────────────────────────
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");

sidebarToggle.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
});

// ─── Navigation ────────────────────────────────────
const pageMeta = {
  profile:     { title: "Profilul meu",           sub: "Informațiile contului tău Planora" },
  invitations: { title: "Invitațiile mele",        sub: "Evenimente la care ai fost invitat" },
  search:      { title: "Căutare eveniment",       sub: "Găsește evenimente după nume sau regiune" },
  become:      { title: "Devin-o organizator",     sub: "Accesează funcționalități avansate" },
};

window.navigateTo = function(page) {
  document.querySelectorAll(".page-section").forEach(s => {
    s.classList.remove("active");
    s.classList.add("hidden");
  });

  document.querySelectorAll(".nav-item[data-page]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });

  const section = document.getElementById(`page-${page}`);
  if (section) {
    section.classList.remove("hidden");
    section.classList.add("active");
  }

  const meta = pageMeta[page] || {};
  document.getElementById("pageTitle").textContent = meta.title || "";
  document.getElementById("pageSubtitle").textContent = meta.sub || "";
};

// ─── Logout ────────────────────────────────────────
document.getElementById("logoutBtn").addEventListener("click", () => {
  clearToken();
  window.location.href = "/";
});

// ─── Helpers ───────────────────────────────────────
function getInitials(first, last) {
  return ((first?.[0] || "") + (last?.[0] || "")).toUpperCase() || "??";
}

function formatDate(str) {
  if (!str) return "—";
  try {
    return new Date(str).toLocaleDateString("ro-RO", {
      day: "numeric", month: "long", year: "numeric"
    });
  } catch { return str; }
}

function formatDateTime(dateStr, timeStr) {
  const date = dateStr ? formatDate(dateStr) : "—";
  return timeStr ? `${date}, ora ${timeStr}` : date;
}

// ─── Profile ───────────────────────────────────────
function renderProfile(user) {
  const initials = getInitials(user.first_name, user.last_name);
  const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email;
  const roleLabel = user.role === "ORGANIZER" ? "Organizator" : "Invitat";

  document.getElementById("profileAvatar").textContent = initials;
  document.getElementById("avatarMini").textContent = initials;
  document.getElementById("profileName").textContent = fullName;
  document.getElementById("roleBadge").textContent = roleLabel;

  document.getElementById("fieldFirstName").textContent = user.first_name || "—";
  document.getElementById("fieldLastName").textContent = user.last_name || "—";
  document.getElementById("fieldEmail").textContent = user.email || "—";
  document.getElementById("fieldPhone").textContent = user.phone || "—";
  document.getElementById("fieldRole").textContent = roleLabel;
  document.getElementById("fieldSince").textContent = formatDate(user.created_at);
}

// ─── Invitations ───────────────────────────────────
const invOverlay = document.getElementById("invOverlay");
const invPanelClose = document.getElementById("invPanelClose");

invPanelClose.addEventListener("click", closeInvDetail);

invOverlay.addEventListener("click", (e) => {
  if (e.target === invOverlay) closeInvDetail();
});

function closeInvDetail() {
  invOverlay.classList.add("hidden");
}

window.closeInvDetail = closeInvDetail;

function statusDot(status) {
  if (status === "ACCEPTED") return "accepted";
  if (status === "DECLINED") return "declined";
  return "";
}

function statusLabel(status) {
  if (status === "ACCEPTED") return "Acceptat";
  if (status === "DECLINED") return "Refuzat";
  return "În așteptare";
}

function renderInvCard(inv, delay = 0) {
  const div = document.createElement("div");
  div.className = "inv-card";
  div.style.animationDelay = `${delay}ms`;

  const dotClass = statusDot(inv.status);
  const title = inv.eventTitle || inv.event?.title || inv.title || "Eveniment";
  const date = formatDate(inv.eventDate || inv.event?.event_date || inv.event_date);

  div.innerHTML = `
    <div class="inv-card__dot ${dotClass ? `inv-card__dot--${dotClass}` : ""}"></div>
    <div class="inv-card__info">
      <div class="inv-card__title">${title}</div>
      <div class="inv-card__meta">${date}</div>
    </div>
    <svg class="inv-card__arrow" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;

  div.addEventListener("click", () => openInvDetail(inv.id));
  return div;
}

async function openInvDetail(invId) {
  const content = document.getElementById("invPanelContent");
  content.innerHTML = `<p style="color:#8888aa;font-size:0.85rem;text-align:center;padding:24px 0;">Se încarcă...</p>`;
  invOverlay.classList.remove("hidden");

  try {
    const res = await fetch(`${API}/invitations/${invId}`, { headers });
    if (!res.ok) throw new Error();
    const inv = await res.json();
    renderInvDetail(inv);
  } catch {
    content.innerHTML = `<p style="color:#f87171;font-size:0.85rem;">Nu s-au putut încărca detaliile.</p>`;
  }
}

function renderInvDetail(inv) {
  const content = document.getElementById("invPanelContent");
  const status = inv.status || "PENDING";
  const badgeClass = status === "ACCEPTED" ? "accepted" : status === "DECLINED" ? "declined" : "pending";
  const title = inv.eventTitle || inv.event?.title || "Eveniment";
  const location = inv.event?.location || inv.location || "—";
  const eventDate = formatDateTime(
    inv.event?.event_date || inv.eventDate,
    inv.event?.event_time || inv.eventTime
  );
  const organizer = inv.organizer || inv.event?.organizer || "—";
  const desc = inv.event?.description || inv.description || "";

  const actionsHtml = status === "PENDING" ? `
    <div class="inv-detail-actions">
      <button class="inv-action-btn inv-action-btn--accept" onclick="respondInv(${inv.id}, 'ACCEPTED')">Acceptă invitația</button>
      <button class="inv-action-btn inv-action-btn--decline" onclick="respondInv(${inv.id}, 'DECLINED')">Refuză</button>
    </div>
  ` : "";

  content.innerHTML = `
    <h2 class="inv-detail-title">${title}</h2>
    <span class="inv-detail-badge inv-detail-badge--${badgeClass}">${statusLabel(status)}</span>
    ${desc ? `<p style="font-size:0.85rem;color:#a0a0c0;line-height:1.65;margin:0 0 18px;">${desc}</p>` : ""}
    <div class="inv-detail-fields">
      <div class="inv-detail-field">
        <span class="inv-detail-field__label">Data și ora</span>
        <span class="inv-detail-field__value">${eventDate}</span>
      </div>
      <div class="inv-detail-field">
        <span class="inv-detail-field__label">Locație</span>
        <span class="inv-detail-field__value">${location}</span>
      </div>
      <div class="inv-detail-field">
        <span class="inv-detail-field__label">Organizator</span>
        <span class="inv-detail-field__value">${organizer}</span>
      </div>
    </div>
    ${actionsHtml}
  `;
}

window.respondInv = async function(invId, status) {
  try {
    const res = await fetch(`${API}/invitations/${invId}/respond`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error();
    closeInvDetail();
    loadInvitations();
  } catch {
    alert("A apărut o eroare. Încearcă din nou.");
  }
};

async function loadInvitations() {
  const list = document.getElementById("invList");
  const empty = document.getElementById("invEmpty");
  const badge = document.getElementById("invBadge");

  try {
    const res = await fetch(`${API}/invitations/mine`, { headers });
    if (!res.ok) throw new Error();

    const data = await res.json();
    list.innerHTML = "";

    if (!data || !data.length) {
      empty.classList.remove("hidden");
      return;
    }

    const pending = data.filter(i => !i.status || i.status === "PENDING").length;
    if (pending > 0) {
      badge.textContent = pending;
      badge.classList.remove("hidden");
    }

    data.forEach((inv, i) => list.appendChild(renderInvCard(inv, i * 50)));

  } catch {
    list.innerHTML = "";
    empty.classList.remove("hidden");
  }
}

// ─── Search ────────────────────────────────────────
window.switchSearchTab = function(tab) {
  const isName = tab === "name";
  document.getElementById("tabName").classList.toggle("active", isName);
  document.getElementById("tabRegion").classList.toggle("active", !isName);
  document.getElementById("searchPanelName").classList.toggle("active", isName);
  document.getElementById("searchPanelName").classList.toggle("hidden", !isName);
  document.getElementById("searchPanelRegion").classList.toggle("active", !isName);
  document.getElementById("searchPanelRegion").classList.toggle("hidden", isName);
};

function renderSearchResults(events, container) {
  container.innerHTML = "";

  if (!events || !events.length) {
    container.innerHTML = `<div class="search-no-results">Niciun eveniment găsit.</div>`;
    return;
  }

  events.forEach((ev, i) => {
    const card = document.createElement("div");
    card.className = "search-result-card";
    card.style.animationDelay = `${i * 50}ms`;
    card.innerHTML = `
      <div>
        <div class="search-result-card__title">${ev.title || "Eveniment"}</div>
        <div class="search-result-card__meta">
          ${formatDate(ev.event_date || ev.eventDate)}
          ${ev.location ? ` · ${ev.location}` : ""}
        </div>
      </div>
      <span style="font-size:0.65rem;font-weight:600;padding:3px 9px;border-radius:99px;background:rgba(52,211,153,0.1);color:#34d399;border:1px solid rgba(52,211,153,0.2);">Public</span>
    `;
    container.appendChild(card);
  });
}

// Search by name
document.getElementById("nameSearchBtn").addEventListener("click", searchByName);
document.getElementById("nameSearchInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchByName();
});

async function searchByName() {
  const query = document.getElementById("nameSearchInput").value.trim();
  const container = document.getElementById("nameResults");
  if (!query) return;

  container.innerHTML = `<div class="search-no-results">Se caută...</div>`;

  try {
    const res = await fetch(`${API}/events/search?name=${encodeURIComponent(query)}`, { headers });
    if (!res.ok) throw new Error();
    const data = await res.json();
    renderSearchResults(data, container);
  } catch {
    container.innerHTML = `<div class="search-no-results" style="color:#f87171;">Eroare la căutare. Încearcă din nou.</div>`;
  }
}

// Search by region
document.getElementById("regionSearchBtn").addEventListener("click", searchByRegion);

async function searchByRegion() {
  const country = document.getElementById("regCountry").value.trim();
  const county  = document.getElementById("regCounty").value.trim();
  const city    = document.getElementById("regCity").value.trim();
  const from    = document.getElementById("regFrom").value;
  const to      = document.getElementById("regTo").value;

  const container = document.getElementById("regionResults");
  container.innerHTML = `<div class="search-no-results">Se caută...</div>`;

  const params = new URLSearchParams();
  if (country) params.append("country", country);
  if (county)  params.append("county", county);
  if (city)    params.append("city", city);
  if (from)    params.append("from", from);
  if (to)      params.append("to", to);

  try {
    const res = await fetch(`${API}/events/search?${params.toString()}`, { headers });
    if (!res.ok) throw new Error();
    const data = await res.json();
    renderSearchResults(data, container);
  } catch {
    container.innerHTML = `<div class="search-no-results" style="color:#f87171;">Eroare la căutare. Încearcă din nou.</div>`;
  }
}

// ─── Become organizer ──────────────────────────────
async function loadBecomeText() {
  const content = document.getElementById("becomeContent");
  try {
    const res = await fetch("./DevinoMembru.txt");
    if (!res.ok) throw new Error();
    const text = await res.text();
    content.textContent = text;
  } catch {
    content.textContent = "Conținut indisponibil momentan.";
  }
}

document.getElementById("becomeBtn").addEventListener("click", async () => {
  const btn = document.getElementById("becomeBtn");
  const status = document.getElementById("becomeStatus");

  btn.disabled = true;
  btn.textContent = "Se procesează...";

  try {
    const res = await fetch(`${API}/users/upgrade`, { method: "POST", headers });
    if (!res.ok) throw new Error();
    status.textContent = "Cererea a fost trimisă! Vei fi notificat pe email.";
    status.style.color = "#34d399";
  } catch {
    status.textContent = "Funcționalitate disponibilă în curând.";
    status.style.color = "#8888aa";
    btn.disabled = false;
    btn.textContent = "Solicită upgrade";
  }
});

// ─── Init ──────────────────────────────────────────
async function init() {
  const user = await requireAuth();
  if (!user) return;

  renderProfile(user);
  loadInvitations();
  loadBecomeText();
}

init();
