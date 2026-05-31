/* ============ AUTH MODULE ============ */

function showAuthTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  document.getElementById('loginTab').classList.toggle('active', tab === 'login');
  document.getElementById('registerTab').classList.toggle('active', tab === 'register');
}

function quickLogin(username, password) {
  document.getElementById('loginUsername').value = username;
  document.getElementById('loginPassword').value = password;
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  errorEl.classList.add('hidden');
  btn.innerHTML = '<span class="btn-text">Kirilmoqda...</span>';
  btn.disabled = true;

  try {
    const data = await api('POST', '/auth/login', { username, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    currentUser = data.user;
    showToast('Muvaffaqiyatli kirildi! 🎉', 'success');
    showMainApp();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.remove('hidden');
  } finally {
    btn.innerHTML = '<span class="btn-text">Kirish</span>';
    btn.disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const username = document.getElementById('regUsername').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const role = document.getElementById('regRole').value;
  const errorEl = document.getElementById('regError');

  errorEl.classList.add('hidden');

  try {
    await api('POST', '/auth/register', { name, username, email, password, role });
    showToast('Ro\'yxatdan o\'tildi! Endi kiring.', 'success');
    document.getElementById('loginUsername').value = username;
    document.getElementById('loginPassword').value = password;
    showAuthTab('login');
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.remove('hidden');
  }
}

function handleLogout() {
  localStorage.clear();
  currentUser = null;
  allCourses = [];
  showToast('Chiqildi!', 'info');
  showLoginPage();
  // Reset forms
  document.getElementById('loginForm').reset();
  document.getElementById('loginError').classList.add('hidden');
}
