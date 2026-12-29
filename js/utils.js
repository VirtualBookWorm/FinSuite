/**
 * FinSuite — Core Utilities & SPA Navigation
 */

const formatINR = (num) => {
  const val = isNaN(num) ? 0 : Math.round(num);
  return '₹' + val.toLocaleString('en-IN');
};

const showToast = (msg) => {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-msg');
  if (!toast || !toastMsg) return;
  toastMsg.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 2600);
};

function syncFromRange(rngId, inpId, callback) {
  document.getElementById(inpId).value = document.getElementById(rngId).value;
  callback();
}

function syncFromInput(inpId, rngId, callback) {
  const inp = document.getElementById(inpId);
  const rng = document.getElementById(rngId);
  const val = parseFloat(inp.value);
  if (!isNaN(val)) {
    rng.value = Math.min(Math.max(val, parseFloat(rng.min)), parseFloat(rng.max));
  }
  callback();
}

let currentSection = 'home';

function navigate(section) {
  currentSection = section;
  ['home', 'sip', 'loan', 'split'].forEach((id) => {
    const el = document.getElementById('section-' + id);
    if (el) el.classList.toggle('hidden', id !== section);
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const active = btn.dataset.nav === section;
    btn.className = active
      ? 'nav-btn px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 bg-indigo-600 text-white shadow-sm'
      : 'nav-btn px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 text-slate-300 hover:bg-slate-800 hover:text-white';
  });

  document.querySelectorAll('.nav-btn-mobile').forEach((btn) => {
    const active = btn.dataset.nav === section;
    btn.className = active
      ? 'nav-btn-mobile w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2.5 bg-indigo-600 text-white'
      : 'nav-btn-mobile w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-slate-300 hover:bg-slate-800';
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (section === 'sip' && typeof calculateSIP === 'function') calculateSIP();
  if (section === 'loan') {
    if (typeof calculateEligibility === 'function') calculateEligibility();
    if (typeof calculateEMI === 'function') calculateEMI();
  }
  if (section === 'split' && typeof renderSplitAll === 'function') renderSplitAll();
}

function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (menu) menu.classList.toggle('hidden');
}

const THEME_STORAGE_KEY = 'finsuite_theme';

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);

  const toggleIcons = (sunId, moonId) => {
    const sun = document.getElementById(sunId);
    const moon = document.getElementById(moonId);
    if (sun) sun.classList.toggle('hidden', !isDark);
    if (moon) moon.classList.toggle('hidden', isDark);
  };
  toggleIcons('icon-sun', 'icon-moon');
  toggleIcons('icon-sun-mobile', 'icon-moon-mobile');

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isDark ? '#020617' : '#0f172a');
}

function initTheme() {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function toggleTheme() {
  const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  localStorage.setItem(THEME_STORAGE_KEY, next);
  applyTheme(next);
}