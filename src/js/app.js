import './api.js';
import './store.js';
import './auth.js';
import './map.js';
import './route.js';
import './property/property-card.js';
import './property/property-form.js';
import './property/property-detail.js';
import './property/property-gallery.js';
import './planner.js';
import './developers.js';
import './users.js';
import './profile.js';
import './search.js';
import './modal.js';
import './toast.js';

import { initData } from './store.js';

let currentView = 'map';
window.currentDistCity = '', window.currentDistName = '';

function showView(name) {
  document.querySelectorAll('.view').forEach(v => {
    v.classList.remove('active');
    v.style.display = '';
  });
  const v = document.getElementById('view-' + name);
  if (v) v.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const nb = document.getElementById('nav-' + name);
  if (nb) nb.classList.add('active');
  currentView = name;

  if (name === 'map') {
    const mapView = document.getElementById('view-map');
    if (mapView) {
      mapView.style.display = '';
      mapView.classList.add('active');
    }
    const rp = document.querySelector('.route-panel');
    if (rp) rp.style.display = '';

setTimeout(async () => {
  if (!window.ymapInst) await initMap();
  if (window.ymapInst) window.ymapInst.container.fitToViewport();
  renderRoute();
}, 50);
  } else {
    const mapView = document.getElementById('view-map');
    if (mapView) {
      mapView.classList.remove('active');
      mapView.style.display = 'none';
    }
    if (name === 'all') renderAllCards();
    if (name === 'planner') renderPlanner();
    if (name === 'devs') renderDevs();
    if (name === 'admin') renderAdmin();
    if (name === 'profile') renderProfile();
    if (name === 'district') renderDistrictCards();
    if (name === 'clients') {
      if (typeof window.initClientsData === 'function') {
        window.initClientsData().then(() => {
          window.renderClients();
        });
      }
    }
    if (name === 'blacklist') {
      if (typeof window.initClientsData === 'function') {
        window.initClientsData().then(() => {
          window.renderBlacklist();
        });
      }
    }
  }
}

function toggleNav(id) {
  const sub = document.getElementById('nav-' + id);
  const chev = document.getElementById('chev-' + id);
  const open = sub.classList.contains('open');
  sub.classList.toggle('open', !open);
  if (chev) chev.classList.toggle('open', !open);
}

function showDistrict(city, district) {
  window.currentDistCity = city;
  window.currentDistName = district;
  document.getElementById('distTitle').textContent = `${district}${city !== 'Прочее' ? ', ' + city : ''}`;
  showView('district');
}

function initUI() {
  const name = currentUser.name.split(' ');
  const shortName = name[0] + (name[1] ? ' ' + name[1][0] + '.' : '') + (name[2] ? name[2][0] + '.' : '');
  document.getElementById('topName').textContent = shortName;
  document.getElementById('topRole').textContent = currentUser.role === 'admin' ? 'Администратор' : 'Агент';
  const initials = currentUser.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  document.getElementById('topAvatar').textContent = initials;

  const adminEl = document.querySelector('.admin-only');
  if (adminEl) adminEl.style.display = currentUser.role === 'admin' ? '' : 'none';

  document.getElementById('badgeAll').textContent = load('properties', []).length;
  document.getElementById('badgeDevs').textContent = load('developers', []).length;

  updateDistricts();
  toggleSellerFields();
  document.getElementById('propSeller').onchange = toggleSellerFields;
  document.getElementById('evDate').value = new Date().toISOString().split('T')[0];

  initPhotoDropZone();
  renderRoute();
  setTimeout(initMap, 100);
}

function refreshAll() {
  renderMapPins();
  if (currentView === 'all') renderAllCards();
  if (currentView === 'district') renderDistrictCards();
  if (currentView === 'profile') renderProfile();
  if (currentView === 'devs') renderDevs();
  if (currentView === 'clients' && typeof window.renderClients === 'function') {
    window.initClientsData().then(() => {
      window.renderClients();
    });
  }
  if (currentView === 'blacklist' && typeof window.renderBlacklist === 'function') {
    window.initClientsData().then(() => {
      window.renderBlacklist();
    });
  }
  document.getElementById('badgeAll').textContent = load('properties', []).length;
  document.getElementById('badgeDevs').textContent = load('developers', []).length;
  
  // Обновляем счетчики клиентов и черного списка
  if (typeof window.updateClientsCount === 'function') {
    window.updateClientsCount();
  }
  if (typeof window.updateBlacklistCount === 'function') {
    window.updateBlacklistCount();
  }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('loginScreen').style.display !== 'none') window.doLogin();
});

initData().then(() => {
  console.log('Данные загружены');
});

// Экспортируем все необходимые функции в глобальную область видимости
window.showView = showView;
window.toggleNav = toggleNav;
window.showDistrict = showDistrict;
window.initUI = initUI;
window.refreshAll = refreshAll;