/* ============ CORE APP ENGINE ============ */
const API = '/api';
let currentUser = null;
let currentPage = 'dashboard';
let allCourses = [];

// ---------- API Helper ----------
async function api(method, endpoint, body) {
  const token = localStorage.getItem('token');
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + endpoint, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Xato yuz berdi');
  return data;
}

// ---------- Toast ----------
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type] || '🔔'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ---------- Navigation ----------
function navigateTo(page) {
  currentPage = page;
  // Update nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
  // Update pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pageEl = document.getElementById(`page-${page}`);
  if (pageEl) pageEl.classList.add('active');

  // Update topbar title
  const titles = {
    dashboard: '📊 Dashboard',
    courses: '📚 Kurslar',
    lessons: '📖 Darslar',
    assignments: '📝 Topshiriqlar',
    grades: '🏆 Baholar',
    attendance: '📅 Davomat',
    users: '👥 Foydalanuvchilar'
  };
  document.getElementById('topbarTitle').textContent = titles[page] || page;

  // Load page data
  const loaders = {
    dashboard: loadDashboard,
    courses: loadCourses,
    lessons: loadLessons,
    assignments: loadAssignments,
    grades: loadGrades,
    attendance: loadAttendance,
    users: loadUsers
  };
  if (loaders[page]) loaders[page]();

  // Close sidebar on mobile
  if (window.innerWidth <= 900) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

// ---------- Sidebar ----------
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ---------- Modal ----------
function openModal(title, bodyHTML) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHTML;
  document.getElementById('modalOverlay').classList.remove('hidden');
}

function closeAllModals() {
  document.getElementById('modalOverlay').classList.add('hidden');
}

function closeModal(e) {
  if (e.target === document.getElementById('modalOverlay')) closeAllModals();
}

// ---------- Helpers ----------
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('uz-UZ', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('uz-UZ', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Hozirgina';
  if (mins < 60) return `${mins} daqiqa oldin`;
  if (hours < 24) return `${hours} soat oldin`;
  return `${days} kun oldin`;
}

function getCourseColor(idx) {
  const colors = ['#6c63ff', '#ff6584', '#43e97b', '#f7b731', '#0abde3', '#fd7272', '#a29bfe'];
  return colors[idx % colors.length];
}

function getCourseEmoji(subject) {
  const map = {
    'matematika': '📐', 'fizika': '⚛️', 'kimyo': '🧪', 'biologiya': '🌿',
    'tarix': '📜', 'ingliz': '🌍', 'ona tili': '🗣️', 'informatika': '💻',
    'algebra': '📐', 'geometriya': '📏', 'adabiyot': '📚'
  };
  const key = (subject || '').toLowerCase();
  return Object.entries(map).find(([k]) => key.includes(k))?.[1] || '📚';
}

function getRoleUz(role) {
  const map = { admin: '👑 Admin', teacher: '📚 O\'qituvchi', student: '🎓 O\'quvchi' };
  return map[role] || role;
}

// ---------- Init ----------
async function initApp() {
  const token = localStorage.getItem('token');
  const userData = localStorage.getItem('user');

  if (!token || !userData) {
    showLoginPage();
    return;
  }

  try {
    currentUser = JSON.parse(userData);
    currentUser = await api('GET', '/auth/me');
    localStorage.setItem('user', JSON.stringify(currentUser));
    showMainApp();
  } catch {
    localStorage.clear();
    showLoginPage();
  }
}

function showLoginPage() {
  document.getElementById('loginPage').classList.remove('hidden');
  document.getElementById('mainApp').classList.add('hidden');
}

function showMainApp() {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');

  // Set user info
  const avatarEmoji = { admin: '👑', teacher: '📚', student: '🎓' }[currentUser.role] || '👤';
  document.getElementById('sidebarAvatar').textContent = avatarEmoji;
  document.getElementById('sidebarName').textContent = currentUser.name;
  document.getElementById('sidebarRole').textContent = getRoleUz(currentUser.role);
  document.getElementById('topbarAvatar').textContent = avatarEmoji;
  document.getElementById('topbarName').textContent = currentUser.name;

  // Hide users nav for non-admins
  const navUsers = document.getElementById('navUsers');
  if (currentUser.role !== 'admin') navUsers.style.display = 'none';

  // Show add buttons based on role
  if (['teacher', 'admin'].includes(currentUser.role)) {
    ['addCourseBtn', 'addLessonBtn', 'addAssignBtn', 'addAttendBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = '';
    });
  }

  navigateTo('dashboard');
}

// Start app
document.addEventListener('DOMContentLoaded', initApp);
