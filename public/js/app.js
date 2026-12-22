// ── Shared utilities ────────────────────────────────────────────

const API = window.location.origin + '/api';

async function apiFetch(url, options = {}) {
  try {
    const res = await fetch(url, options);

    let data;
    const contentType = res.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
      data = await res.json();
    } else {
      const text = await res.text();
      throw new Error(text || "Invalid server response");
    }

    if (!res.ok) {
      throw new Error(data?.error || "API request failed");
    }

    return data;
  } catch (err) {
    console.error("API Error:", err.message);
    throw err;
  }
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

// Expired or missing server session: return to sign-in
const rawFetch = window.fetch.bind(window);
window.fetch = async (...args) => {
  const res = await rawFetch(...args);
  if (res.status === 401) { localStorage.clear(); window.location.href = '/index.html'; }
  return res;
};

// Auth guard
function requireAuth() {
  const role = localStorage.getItem('role');
 if (!role) {
  window.location.href = '/index.html';
  throw new Error('Unauthorized');
}
  return role;
}

function getUser() {
  return {
    role: localStorage.getItem('role'),
    patientId: localStorage.getItem('patientId'),
    doctorId: localStorage.getItem('doctorId'),
    label: localStorage.getItem('userLabel') || 'User'
  };
}



async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  localStorage.clear();
  window.location.href = '/index.html';
}

// Toast notifications
function showToast(msg, type = 'success') {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  t.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// Render sidebar + topbar
function renderLayout(activePage, pageTitle, pageSubtitle) {
  const user = getUser();
  const isAdmin = user.role === 'admin';
  const isDoctor = user.role === 'doctor';
  const initials = user.label.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const adminNav = `
    <div class="nav-section">Management</div>
    <a class="nav-item ${activePage === 'patients' ? 'active' : ''}" href="/pages/patients.html"><i class="bi bi-people"></i> Patients</a>
    <a class="nav-item ${activePage === 'doctors' ? 'active' : ''}" href="/pages/doctors.html"><i class="bi bi-person-badge"></i> Doctors</a>
    <a class="nav-item ${activePage === 'appointments' ? 'active' : ''}" href="/pages/appointments.html"><i class="bi bi-calendar3"></i> Appointments</a>
    <div class="nav-section">Medical Records</div>
    <a class="nav-item ${activePage === 'prescriptions' ? 'active' : ''}" href="/pages/prescriptions.html"><i class="bi bi-capsule"></i> Prescriptions</a>
    <a class="nav-item ${activePage === 'reports' ? 'active' : ''}" href="/pages/reports.html"><i class="bi bi-file-medical"></i> Lab Reports</a>
    <a class="nav-item ${activePage === 'recommendations' ? 'active' : ''}" href="/pages/recommendations.html"><i class="bi bi-lightbulb"></i> Recommendations</a>`;

  const doctorNav = `
    <div class="nav-section">Clinical Workspace</div>
    <a class="nav-item ${activePage === 'appointments' ? 'active' : ''}" href="/pages/doctor-dashboard.html"><i class="bi bi-calendar3"></i> My Appointments</a>
    <a class="nav-item" href="/pages/doctor-dashboard.html#schedule"><i class="bi bi-clock"></i> My Schedule</a>`;

  const patientNav = `
    <div class="nav-section">My Health</div>
    <a class="nav-item ${activePage === 'my-profile' ? 'active' : ''}" href="/pages/my-profile.html"><i class="bi bi-person-circle"></i> My Profile</a>
    <a class="nav-item ${activePage === 'appointments' ? 'active' : ''}" href="/pages/appointments.html"><i class="bi bi-calendar3"></i> My Appointments</a>
    <a class="nav-item ${activePage === 'prescriptions' ? 'active' : ''}" href="/pages/prescriptions.html"><i class="bi bi-capsule"></i> My Prescriptions</a>
    <a class="nav-item ${activePage === 'reports' ? 'active' : ''}" href="/pages/reports.html"><i class="bi bi-file-medical"></i> My Lab Reports</a>
    <a class="nav-item ${activePage === 'recommendations' ? 'active' : ''}" href="/pages/recommendations.html"><i class="bi bi-lightbulb"></i> Health Tips</a>`;

  document.body.innerHTML = `
    <div id="toast-container"></div>

    <aside class="sidebar">
      <div class="sidebar-logo">
        <div class="logo-icon-sm">🏥</div>
        <div class="logo-name">Medi<span>Care+</span></div>
      </div>
      <div class="sidebar-user">
        <div class="avatar">${initials}</div>
        <div class="user-info">
          <div class="user-name">${user.label}</div>
          <div class="user-role">${isAdmin ? 'Administrator' : (isDoctor ? 'Doctor' : 'Patient')}</div>
        </div>
      </div>
      <nav class="sidebar-nav">
        <a class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" href="/pages/dashboard.html"><i class="bi bi-grid"></i> Dashboard</a>
        ${isAdmin ? adminNav : (isDoctor ? doctorNav : patientNav)}
        <div class="nav-section">System</div>
        ${isAdmin ? '<a class="nav-item" href="/pages/sql-explorer.html"><i class="bi bi-terminal"></i> SQL Explorer</a>' : ''}
      </nav>
      <div class="sidebar-bottom">
        <a class="nav-item" onclick="logout()" style="cursor:pointer"><i class="bi bi-box-arrow-left"></i> Logout</a>
      </div>
    </aside>

    <div class="main-content">
      <div class="topbar">
        <div>
          <div class="page-title">${pageTitle}</div>
          <div class="page-subtitle">${pageSubtitle}</div>
        </div>
        <div class="topbar-actions">
          <div class="search-bar" style="position:relative;${isAdmin ? '' : 'display:none'}">
            <i class="bi bi-search" style="color:var(--muted);font-size:14px"></i>
            <input type="text" placeholder="Search patients, doctors..." id="global-search" autocomplete="off">
            <div class="search-results" id="search-results" style="display:none"></div>
          </div>
        </div>
      </div>
      <div class="page-body" id="page-body"></div>
    </div>
  `;

  // Global search
  const searchInput = document.getElementById('global-search');
  const searchResults = document.getElementById('search-results');
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const q = searchInput.value.trim();
    if (q.length < 2) { searchResults.style.display = 'none'; return; }
    searchTimer = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/search?q=${encodeURIComponent(q)}`);
        if(!res.ok) return;
        const data = await res.json();
        if (!data.length) { searchResults.style.display = 'none'; return; }
        searchResults.innerHTML = data.map(r => `
          <div class="search-result-item" onclick="handleSearchClick('${r.type}','${r.id}')">
            <span style="font-size:18px">${r.type === 'Patient' ? '👤' : '👨‍⚕️'}</span>
            <div>
              <div style="font-size:13px;font-weight:600">${r.name}</div>
              <div style="font-size:11px;color:var(--muted)">${r.type} · ${r.detail}</div>
            </div>
          </div>`).join('');
        searchResults.style.display = 'block';
      } catch {}
    }, 300);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.search-bar')) searchResults.style.display = 'none';
  });
}

function handleSearchClick(type, id) {
  document.getElementById('search-results').style.display = 'none';
  if (type === 'Patient') window.location.href = `/pages/patients.html?view=${id}`;
  else window.location.href = `/pages/doctors.html?view=${id}`;
}

// Helpers
function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatTime(t) {
  if (!t || !t.includes(':')) return '—';  // ✅ FIX

  const [h, m] = t.split(':');
  const hr = parseInt(h);

  return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
}
function statusBadge(status) {
  const map = {
    'Completed': 'success', 'Active': 'success', 'Normal': 'success',
    'Scheduled': 'info', 'Pending': 'warning',
    'Cancelled': 'danger', 'Expired': 'muted', 'Abnormal': 'danger', 'Dismissed': 'muted'
  };
  return `<span class="badge badge-${map[status] || 'muted'}">${status}</span>`;
}
function priorityBadge(p) {
  const map = { High: 'danger', Medium: 'warning', Low: 'success' };
  return `<span class="badge badge-${map[p] || 'muted'}">${p}</span>`;
}
function genId(prefix) {
  return prefix + Date.now() + Math.floor(Math.random() * 1000);
}
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
