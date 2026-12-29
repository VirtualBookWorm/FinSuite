/**
 * FinSuite — Application Initialization
 */

window.addEventListener('DOMContentLoaded', () => {
  initTheme();
  const dateInput = document.getElementById('exp-date');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }
  navigate('home');
  selectLoanType('home');
  updateStorageMonitor();

  // Register Service Worker for offline PWA support
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});