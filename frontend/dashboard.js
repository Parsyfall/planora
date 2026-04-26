import { API, clearToken, requireAuth, fetchJson } from './auth.js';

const state = {
  user: null,
  invitations: [],
  ownEvents: [],
  currentPage: 'overview',
  selectedInvitation: null,
  locationAbortController: null,
  eventLocationAbortController: null
};

const $ = (id) => document.getElementById(id);

const elements = {
  sidebar: $('sidebar'),
  openSidebarBtn: $('openSidebarBtn'),
  mobileBackdrop: $('mobileBackdrop'),
  logoutBtn: $('logoutBtn'),
  pageTitle: $('pageTitle'),
  roleChip: $('roleChip'),
  sidebarName: $('sidebarName'),
  sidebarEmail: $('sidebarEmail'),
  sidebarRole: $('sidebarRole'),
  sidebarAvatar: $('sidebarAvatar'),
  heroAvatar: $('heroAvatar'),
  heroName: $('heroName'),
  heroMeta: $('heroMeta'),
  fieldEmail: $('fieldEmail'),
  fieldPhone: $('fieldPhone'),
  fieldRole: $('fieldRole'),
  fieldSince: $('fieldSince'),
  statTotalInvitations: $('statTotalInvitations'),
  statPendingInvitations: $('statPendingInvitations'),
  statAcceptedInvitations: $('statAcceptedInvitations'),
  statOwnEvents: $('statOwnEvents'),
  invitationBadge: $('invitationBadge'),
  invitationList: $('invitationList'),
  invitationEmpty: $('invitationEmpty'),
  invitationModal: $('invitationModal'),
  closeInvitationModal: $('closeInvitationModal'),
  invitationModalContent: $('invitationModalContent'),
  refreshInvitationsBtn: $('refreshInvitationsBtn'),
  searchForm: $('searchForm'),
  searchTerm: $('searchTerm'),
  searchLocation: $('searchLocation'),
  searchDate: $('searchDate'),
  searchResults: $('searchResults'),
  locationSuggestions: $('locationSuggestions'),
  organizerNavBtn: $('organizerNavBtn'),
  upgradeNavBtn: $('upgradeNavBtn'),
  createEventForm: $('createEventForm'),
  eventFormStatus: $('eventFormStatus'),
  refreshEventsBtn: $('refreshEventsBtn'),
  ownEventsList: $('ownEventsList'),
  ownEventsEmpty: $('ownEventsEmpty'),
  eventLocation: $('eventLocation'),
  eventLocationSuggestions: $('eventLocationSuggestions'),
  inviteForm: $('inviteForm'),
  inviteEventId: $('inviteEventId'),
  inviteEventTitle: $('inviteEventTitle'),
  inviteEmail: $('inviteEmail'),
  inviteStatus: $('inviteStatus'),
  becomeOrganizerBtn: $('becomeOrganizerBtn'),
  upgradeStatus: $('upgradeStatus'),
  editProfileBtn: $('editProfileBtn'),
  cancelEditBtn: $('cancelEditBtn'),
  profileViewMode: $('profileViewMode'),
  profileEditForm: $('profileEditForm'),
  editFirstName: $('editFirstName'),
  editLastName: $('editLastName'),
  editPhone: $('editPhone'),
  editProfileStatus: $('editProfileStatus'),
  fieldFirstName: $('fieldFirstName'),
  fieldLastName: $('fieldLastName')
};

const pageTitles = {
  overview: 'Panou principal',
  invitations: 'Invitațiile mele',
  search: 'Caută evenimente',
  organizer: 'Panou organizator',
  upgrade: 'Devino organizator'
};

function roleLabel(role) {
  return role === 'ORGANIZER' ? 'Organizator' : 'Invitat';
}

function safeText(el, value) {
  if (el) el.textContent = value;
}

function setHidden(el, hidden) {
  if (el) el.classList.toggle('hidden', hidden);
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('ro-RO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function formatDateTime(date, time) {
  const dateLabel = formatDate(date);
  return time ? `${dateLabel}, ${String(time).slice(0, 5)}` : dateLabel;
}

function getInitials(user) {
  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`.toUpperCase();
  return initials || 'PL';
}

function getFullName(user) {
  const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
  return fullName || 'Utilizator Planora';
}

function getInvitationStatusMeta(status) {
  switch (status) {
    case 'accepted':
      return { label: 'Acceptată', className: 'accepted' };
    case 'declined':
      return { label: 'Refuzată', className: 'declined' };
    default:
      return { label: 'În așteptare', className: 'pending' };
  }
}

function setStatus(el, message, type = 'neutral') {
  if (!el) return;
  el.textContent = message;
  el.className = `status status--${type}`;
}

function closeSidebar() {
  elements.sidebar?.classList.remove('is-open');
  elements.mobileBackdrop?.classList.add('hidden');
}

function openSidebar() {
  elements.sidebar?.classList.add('is-open');
  elements.mobileBackdrop?.classList.remove('hidden');
}

function setPage(page) {
  state.currentPage = page;

  document.querySelectorAll('.page').forEach((section) => {
    section.classList.toggle('active', section.id === `page-${page}`);
  });

  document.querySelectorAll('.nav-link[data-page]').forEach((button) => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  safeText(elements.pageTitle, pageTitles[page] || 'Dashboard');
  closeSidebar();
}

function renderUser() {
  const user = state.user;
  if (!user) return;

  const fullName = getFullName(user);
  const initials = getInitials(user);
  const role = roleLabel(user.role);
  const isOrganizer = user.role === 'ORGANIZER';

  safeText(elements.sidebarName, fullName);
  safeText(elements.sidebarEmail, user.email || '—');
  safeText(elements.sidebarRole, role);
  safeText(elements.roleChip, role);
  safeText(elements.heroName, fullName);
  safeText(elements.heroMeta, `${role} · ${formatDate(user.created_at)}`);
  safeText(elements.fieldEmail, user.email || '—');
  safeText(elements.fieldPhone, user.phone || '—');
  safeText(elements.fieldRole, role);
  safeText(elements.fieldSince, formatDate(user.created_at));
  safeText(elements.fieldFirstName, user.first_name || '—');
  safeText(elements.fieldLastName, user.last_name || '—');
  safeText(elements.sidebarAvatar, initials);
  safeText(elements.heroAvatar, initials);

  setHidden(elements.organizerNavBtn, !isOrganizer);
  setHidden(elements.upgradeNavBtn, isOrganizer);

  if (!isOrganizer && state.currentPage === 'organizer') {
    setPage('upgrade');
  }
}

function updateStats() {
  const total = state.invitations.length;
  const pending = state.invitations.filter((item) => item.status === 'pending').length;
  const accepted = state.invitations.filter((item) => item.status === 'accepted').length;

  safeText(elements.statTotalInvitations, String(total));
  safeText(elements.statPendingInvitations, String(pending));
  safeText(elements.statAcceptedInvitations, String(accepted));
  safeText(elements.statOwnEvents, String(state.ownEvents.length));

  if (pending > 0 && elements.invitationBadge) {
    elements.invitationBadge.textContent = String(pending);
    elements.invitationBadge.classList.remove('hidden');
  } else {
    elements.invitationBadge?.classList.add('hidden');
  }
}

function openInvitationModal(invitation) {
  state.selectedInvitation = invitation;

  if (!elements.invitationModal || !elements.invitationModalContent) return;

  const status = getInvitationStatusMeta(invitation.status);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(invitation.location || '')}`;
  const canRespond = invitation.status === 'pending';
  const organizerName = `${invitation.first_name || ''} ${invitation.last_name || ''}`.trim() || invitation.organizer_email || '—';

  elements.invitationModalContent.innerHTML = `
    <p class="eyebrow">Detalii invitație</p>
    <h2 style="margin:0 0 8px; font-size:1.7rem;">${invitation.event_title || 'Eveniment'}</h2>
    <span class="chip" style="margin-bottom:16px;">${status.label}</span>
    ${invitation.description ? `<p class="muted leading">${invitation.description}</p>` : ''}
    <div class="modal-detail-grid">
      <div class="modal-detail-item"><span>Data și ora</span><strong>${formatDateTime(invitation.event_date, invitation.event_time)}</strong></div>
      <div class="modal-detail-item"><span>Locație</span><strong>${invitation.location || '—'}</strong></div>
      <div class="modal-detail-item"><span>Organizator</span><strong>${organizerName}</strong></div>
      <div class="modal-detail-item"><span>Email organizator</span><strong>${invitation.organizer_email || '—'}</strong></div>
    </div>
    <div class="modal-actions">
      <a class="ghost-button" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Deschide în Google Maps</a>
      ${
        canRespond
          ? '<button class="primary-button" id="acceptInvitationBtn" type="button">Acceptă</button><button class="ghost-button" id="declineInvitationBtn" type="button">Refuză</button>'
          : ''
      }
    </div>
  `;

  elements.invitationModal.classList.remove('hidden');

  if (canRespond) {
    $('acceptInvitationBtn')?.addEventListener('click', () => respondToInvitation(invitation.id, 'accepted'));
    $('declineInvitationBtn')?.addEventListener('click', () => respondToInvitation(invitation.id, 'declined'));
  }
}

function closeInvitationModal() {
  elements.invitationModal?.classList.add('hidden');
  state.selectedInvitation = null;
}

function renderInvitations() {
  if (!elements.invitationList) return;

  elements.invitationList.innerHTML = '';

  if (!state.invitations.length) {
    setHidden(elements.invitationEmpty, false);
    return;
  }

  setHidden(elements.invitationEmpty, true);

  state.invitations.forEach((invitation) => {
    const status = getInvitationStatusMeta(invitation.status);
    const card = document.createElement('article');
    card.className = 'invitation-card';
    card.innerHTML = `
      <div class="invitation-dot ${status.className}"></div>
      <div>
        <div class="invitation-title">${invitation.event_title || 'Eveniment'}</div>
        <div class="invitation-meta">${formatDateTime(invitation.event_date, invitation.event_time)} · ${invitation.location || '—'}</div>
      </div>
      <button class="ghost-button" type="button">Detalii</button>
    `;

    card.querySelector('button')?.addEventListener('click', (event) => {
      event.stopPropagation();
      openInvitationModal(invitation);
    });

    card.addEventListener('click', () => openInvitationModal(invitation));
    elements.invitationList.appendChild(card);
  });
}

async function respondToInvitation(id, status) {
  try {
    await fetchJson(`${API}/invitations/${id}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    closeInvitationModal();
    await loadInvitations();
  } catch (error) {
    alert(error.message || 'Nu s-a putut actualiza invitația.');
  }
}

function renderSearchResults(events) {
  if (!elements.searchResults) return;

  elements.searchResults.innerHTML = '';

  if (!events.length) {
    elements.searchResults.innerHTML = '<div class="empty-state">Nu am găsit evenimente pentru criteriile selectate.</div>';
    return;
  }

  events.forEach((event) => {
    const card = document.createElement('article');
    card.className = 'search-result';
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location || '')}`;
    const organizerName = `${event.first_name || ''} ${event.last_name || ''}`.trim() || 'Organizator';

    card.innerHTML = `
      <div>
        <div class="search-result__title">${event.title || 'Eveniment'}</div>
        <div class="search-result__meta">${formatDateTime(event.event_date, event.event_time)} · ${event.location || '—'}</div>
        ${event.description ? `<div class="search-result__meta">${event.description}</div>` : ''}
      </div>
      <div class="search-result__actions">
        <span class="chip">${organizerName}</span>
        <a class="ghost-button" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Vezi locația</a>
      </div>
    `;

    elements.searchResults.appendChild(card);
  });
}

function renderOwnEvents() {
  if (!elements.ownEventsList) return;

  elements.ownEventsList.innerHTML = '';

  if (!state.ownEvents.length) {
    setHidden(elements.ownEventsEmpty, false);
    return;
  }

  setHidden(elements.ownEventsEmpty, true);

  state.ownEvents.forEach((event) => {
    const card = document.createElement('article');
    card.className = 'own-event-card';
    card.innerHTML = `
      <div class="own-event-card__top">
        <div>
          <div class="own-event-card__title">${event.title || 'Eveniment'}</div>
          <div class="own-event-card__meta">${formatDateTime(event.event_date, event.event_time)} · ${event.location || '—'}</div>
        </div>
        <div class="own-event-card__actions">
          <span class="chip">${Number(event.is_public) ? 'Public' : 'Privat'}</span>
          <button class="ghost-button btn-invite" type="button">Invită</button>
          <button class="ghost-button btn-guests" type="button">Invitați</button>
        </div>
      </div>
      ${event.description ? `<div class="own-event-card__meta">${event.description}</div>` : ''}
    `;

    card.querySelector('.btn-invite')?.addEventListener('click', () => openInviteForm(event));
    card.querySelector('.btn-guests')?.addEventListener('click', () => openGuestsModal(event));
    elements.ownEventsList.appendChild(card);
  });
}

function openInviteForm(event) {
  elements.inviteForm?.classList.remove('hidden');
  if (elements.inviteEventId) elements.inviteEventId.value = event.id;
  safeText(elements.inviteEventTitle, event.title || 'Eveniment selectat');
  if (elements.inviteEmail) elements.inviteEmail.value = '';
  setStatus(elements.inviteStatus, 'Introduce emailul invitatului și trimite formularul.', 'neutral');
  elements.inviteEmail?.focus();
}

async function loadInvitations() {
  try {
    state.invitations = await fetchJson(`${API}/invitations/mine`);
  } catch {
    state.invitations = [];
  }

  renderInvitations();
  updateStats();
}

async function loadOwnEvents() {
  if (!state.user || state.user.role !== 'ORGANIZER') {
    state.ownEvents = [];
    renderOwnEvents();
    updateStats();
    return;
  }

  try {
    state.ownEvents = await fetchJson(`${API}/events/mine/list`);
  } catch {
    state.ownEvents = [];
  }

  renderOwnEvents();
  updateStats();
}

async function handleSearchSubmit(event) {
  event.preventDefault();

  const params = new URLSearchParams();
  if (elements.searchTerm?.value.trim()) params.set('term', elements.searchTerm.value.trim());
  if (elements.searchLocation?.value.trim()) params.set('location', elements.searchLocation.value.trim());
  if (elements.searchDate?.value) params.set('eventDate', elements.searchDate.value);

  if (elements.searchResults) {
    elements.searchResults.innerHTML = '<div class="empty-state">Se caută evenimente...</div>';
  }

  try {
    const results = await fetchJson(`${API}/search/events?${params.toString()}`);
    renderSearchResults(results || []);
  } catch (error) {
    if (elements.searchResults) {
      elements.searchResults.innerHTML = `<div class="empty-state">${error.message || 'Căutarea nu a reușit.'}</div>`;
    }
  }
}

async function handleCreateEvent(event) {
  event.preventDefault();

  const formData = new FormData(elements.createEventForm);
  const payload = {
    title: String(formData.get('title') || '').trim(),
    description: String(formData.get('description') || '').trim(),
    location: String(formData.get('location') || '').trim(),
    eventDate: formData.get('eventDate'),
    eventTime: formData.get('eventTime'),
    isPublic: formData.get('isPublic') === 'on'
  };

  if (!payload.title || !payload.location || !payload.eventDate || !payload.eventTime) {
    setStatus(elements.eventFormStatus, 'Titlul, locația, data și ora sunt obligatorii.', 'error');
    return;
  }

  setStatus(elements.eventFormStatus, 'Se creează evenimentul...', 'loading');

  try {
    await fetchJson(`${API}/events`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    elements.createEventForm?.reset();
    setStatus(elements.eventFormStatus, 'Evenimentul a fost creat cu succes.', 'success');
    await loadOwnEvents();
  } catch (error) {
    setStatus(elements.eventFormStatus, error.message || 'Nu s-a putut crea evenimentul.', 'error');
  }
}

async function handleInviteSubmit(event) {
  event.preventDefault();

  const eventId = elements.inviteEventId?.value;
  const email = elements.inviteEmail?.value.trim();

  if (!eventId || !email) {
    setStatus(elements.inviteStatus, 'Selectează un eveniment și introdu emailul invitatului.', 'error');
    return;
  }

  setStatus(elements.inviteStatus, 'Se trimite invitația...', 'loading');

  try {
    await fetchJson(`${API}/invitations`, {
      method: 'POST',
      body: JSON.stringify({ eventId, email })
    });

    if (elements.inviteEmail) elements.inviteEmail.value = '';
    setStatus(elements.inviteStatus, 'Invitația a fost trimisă.', 'success');
  } catch (error) {
    setStatus(elements.inviteStatus, error.message || 'Nu s-a putut trimite invitația.', 'error');
  }
}

async function handleBecomeOrganizer() {
  setStatus(elements.upgradeStatus, 'Se actualizează rolul contului...', 'loading');

  try {
    state.user = await fetchJson(`${API}/users/become-organizer`, { method: 'POST' });
    renderUser();
    await loadOwnEvents();
    updateStats();
    setStatus(elements.upgradeStatus, 'Rolul a fost actualizat. Ai acum acces la panoul de organizator.', 'success');
    setPage('organizer');
  } catch (error) {
    setStatus(elements.upgradeStatus, error.message || 'Nu s-a putut activa rolul de organizator.', 'error');
  }
}

async function fetchLocationSuggestions(query, target, kind = 'search') {
  if (!target || !query || query.trim().length < 2) {
    if (target) {
      target.innerHTML = '';
      target.classList.add('hidden');
    }
    return;
  }

  const controllerKey = kind === 'search' ? 'locationAbortController' : 'eventLocationAbortController';
  state[controllerKey]?.abort();
  state[controllerKey] = new AbortController();

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`,
      {
        signal: state[controllerKey].signal,
        headers: { 'Accept-Language': 'ro' }
      }
    );

    const suggestions = await response.json();
    target.innerHTML = '';

    if (!Array.isArray(suggestions) || !suggestions.length) {
      target.classList.add('hidden');
      return;
    }

    suggestions.forEach((item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'autocomplete-item';
      button.textContent = item.display_name;
      button.addEventListener('click', () => {
        if (kind === 'search' && elements.searchLocation) elements.searchLocation.value = item.display_name;
        if (kind === 'event' && elements.eventLocation) elements.eventLocation.value = item.display_name;
        target.classList.add('hidden');
        target.innerHTML = '';
      });
      target.appendChild(button);
    });

    target.classList.remove('hidden');
  } catch (error) {
    if (error.name !== 'AbortError') {
      target.classList.add('hidden');
    }
  }
}

function debounce(fn, wait = 300) {
  let timeout;
  return (...args) => {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => fn(...args), wait);
  };
}

// ─── Edit Profile ─────────────────────────────────
function openEditProfile() {
  const user = state.user;
  if (elements.editFirstName) elements.editFirstName.value = user?.first_name || '';
  if (elements.editLastName) elements.editLastName.value = user?.last_name || '';
  if (elements.editPhone) elements.editPhone.value = user?.phone || '';
  setStatus(elements.editProfileStatus, '', 'neutral');
  elements.profileViewMode?.classList.add('hidden');
  elements.profileEditForm?.classList.remove('hidden');
  elements.editProfileBtn?.classList.add('hidden');
}

function closeEditProfile() {
  elements.profileViewMode?.classList.remove('hidden');
  elements.profileEditForm?.classList.add('hidden');
  elements.editProfileBtn?.classList.remove('hidden');
}

async function handleEditProfileSubmit(e) {
  e.preventDefault();
  const payload = {
    firstName: elements.editFirstName?.value.trim(),
    lastName: elements.editLastName?.value.trim(),
    phone: elements.editPhone?.value.trim()
  };

  if (!payload.firstName || !payload.lastName) {
    setStatus(elements.editProfileStatus, 'Prenumele și numele sunt obligatorii.', 'error');
    return;
  }

  setStatus(elements.editProfileStatus, 'Se salvează...', 'loading');

  try {
    console.log('PATCH payload:', payload);
    const updated = await fetchJson(`${API}/users/me`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    console.log('PATCH response:', updated);
    state.user = { ...state.user, ...updated };
    renderUser();
    closeEditProfile();
  } catch (error) {
    setStatus(elements.editProfileStatus, error.message || 'Nu s-a putut salva.', 'error');
  }
}

// ─── Guests Modal ──────────────────────────────────
function openGuestsModal(event) {
  const modal = elements.invitationModal;
  const content = elements.invitationModalContent;
  if (!modal || !content) return;

  content.innerHTML = `
    <p class="eyebrow">Invitați eveniment</p>
    <h2 style="margin:0 0 18px; font-size:1.5rem;">${event.title || 'Eveniment'}</h2>
    <div id="guestsList" style="display:grid; gap:10px;">
      <div class="empty-state" style="padding:24px;">Se încarcă...</div>
    </div>
  `;
  modal.classList.remove('hidden');
  loadGuests(event.id);
}

async function loadGuests(eventId) {
  const container = $('guestsList');
  if (!container) return;

  try {
    const guests = await fetchJson(`${API}/invitations/event/${eventId}`);

    if (!guests || !guests.length) {
      container.innerHTML = '<div class="empty-state">Niciun invitat pentru acest eveniment.</div>';
      return;
    }

    container.innerHTML = '';
    guests.forEach((g) => {
      const status = getInvitationStatusMeta(g.status);
      const name = `${g.first_name || ''} ${g.last_name || ''}`.trim() || 'Utilizator neînregistrat';
      const email = g.guest_email || '—';
      const item = document.createElement('div');
      item.className = 'modal-detail-item';
      item.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;';
      item.innerHTML = `
        <div>
          <strong style="display:block; margin-bottom:3px;">${name}</strong>
          <span style="color:var(--muted); font-size:0.82rem;">${email}</span>
        </div>
        <span class="chip chip--${status.className}">${status.label}</span>
      `;
      container.appendChild(item);
    });
  } catch (error) {
    container.innerHTML = `<div class="empty-state">Nu s-au putut încărca invitații: ${error.message || ''}</div>`;
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-link[data-page]').forEach((button) => {
    button.addEventListener('click', () => setPage(button.dataset.page));
  });

  elements.openSidebarBtn?.addEventListener('click', openSidebar);
  elements.mobileBackdrop?.addEventListener('click', closeSidebar);

  elements.logoutBtn?.addEventListener('click', () => {
    clearToken();
    window.location.href = '/';
  });

  elements.closeInvitationModal?.addEventListener('click', closeInvitationModal);
  elements.invitationModal?.addEventListener('click', (event) => {
    if (event.target === elements.invitationModal) closeInvitationModal();
  });

  elements.refreshInvitationsBtn?.addEventListener('click', loadInvitations);
  elements.searchForm?.addEventListener('submit', handleSearchSubmit);
  elements.createEventForm?.addEventListener('submit', handleCreateEvent);
  elements.refreshEventsBtn?.addEventListener('click', loadOwnEvents);
  elements.inviteForm?.addEventListener('submit', handleInviteSubmit);
  elements.becomeOrganizerBtn?.addEventListener('click', handleBecomeOrganizer);
  elements.editProfileBtn?.addEventListener('click', openEditProfile);
  elements.cancelEditBtn?.addEventListener('click', closeEditProfile);
  elements.profileEditForm?.addEventListener('submit', handleEditProfileSubmit);

  const debouncedSearchLocations = debounce((value) => fetchLocationSuggestions(value, elements.locationSuggestions, 'search'));
  const debouncedEventLocations = debounce((value) => fetchLocationSuggestions(value, elements.eventLocationSuggestions, 'event'));

  elements.searchLocation?.addEventListener('input', (event) => debouncedSearchLocations(event.target.value));
  elements.eventLocation?.addEventListener('input', (event) => debouncedEventLocations(event.target.value));

  document.addEventListener('click', (event) => {
    if (!elements.searchLocation?.closest('.autocomplete-shell')?.contains(event.target)) {
      elements.locationSuggestions?.classList.add('hidden');
    }
    if (!elements.eventLocation?.closest('.autocomplete-shell')?.contains(event.target)) {
      elements.eventLocationSuggestions?.classList.add('hidden');
    }
  });
}

async function init() {
  bindEvents();

  state.user = await requireAuth();
  if (!state.user) return;

  renderUser();
  await Promise.all([loadInvitations(), loadOwnEvents()]);

  if (state.user.role !== 'ORGANIZER') {
    elements.organizerNavBtn?.classList.add('hidden');
  }
}

init();
