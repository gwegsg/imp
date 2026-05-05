import { pb } from './api.js';

const DISTRICTS = {
  'Батайск': ['Западный','Северный','Восточный','Центральный','Южный','Новый'],
  'Ростов-на-Дону': ['Советский','Ленинский','Железнодорожный','Октябрьский','Пролетарский','Первомайский'],
  'Красный Сад': ['Центральный'],
  'Кулешовка': ['Центральный'],
  'Донская Чаша': ['Центральный'],
  'Прочее': []
};

let _users = [];
let _properties = [];
let _developers = [];
let _events = [];
let _route = [];

function mapProperty(r) {
  const photos = Array.isArray(r.photos) ? r.photos.map(f => pb.getFileUrl(r, f)) : [];
  return {
    id: r.id, type: r.type, secondary: r.secondary, city: r.city, district: r.district,
    street: r.street, house: r.house, sq: r.sq, price: r.price, mortgage: r.mortgage,
    flag: r.flag, facade: r.facade, seller: r.seller, owner: r.owner, ownerPhone: r.ownerPhone,
    dev: r.dev, devPhone: r.devPhone, desc: r.desc, comment: r.comment, lat: r.lat, lng: r.lng,
    date: r.date, addedBy: r.addedBy, userId: r.user, photos, _raw: r
  };
}

async function loadAllFromPB() {
  try {
    const [propsRes, devsRes, eventsRes, usersRes] = await Promise.all([
      pb.collection('properties').getFullList(),
      pb.collection('developers').getFullList(),
      pb.collection('events').getFullList(),
      pb.collection('users').getFullList()
    ]);
    _properties = propsRes.map(mapProperty);
    _developers = devsRes.map(r => ({ id: r.id, name: r.name, phone: r.phone, addr: r.addr, site: r.site }));
    _events = eventsRes.map(r => ({ id: r.id, type: r.type, date: r.date, time: r.time, addr: r.addr, client: r.client, phone: r.phone, desc: r.desc, comment: r.comment, userId: r.user, agentName: r.agentName }));
    _users = usersRes.map(u => ({ id: u.id, email: u.email, name: u.name, login: u.login, pass: u.pass, phone: u.phone, status: u.status, role: u.role }));
    _route = JSON.parse(localStorage.getItem('route') || '[]');
  } catch (e) {
    console.error('Ошибка загрузки из PocketBase:', e);
    loadDemoData();
    if (!_properties.length && localStorage.getItem('localProperties')) loadPropertiesFromLocal();
  }
}

function loadDemoData() {
  if (_users.length) return;
  _users = [
    { id: 'admin1', name: 'Администратор', login: 'admin', pass: 'admin123', role: 'admin', status: 'active', phone: '+7 918 000-00-00', email: 'admin@pb.local' },
    { id: 'agent1', name: 'Иванов Иван Иванович', login: 'ivanov', pass: 'pass123', role: 'agent', status: 'active', phone: '+7 919 111-22-33', email: 'ivanov@pb.local' }
  ];
  _properties = []; _developers = []; _events = []; _route = [];
}

// ВАЖНО: заполняем демо-пользователями сразу, не дожидаясь PocketBase
loadDemoData();

function load(key, def) {
  if (key === 'users') return _users.length ? _users : def;
  if (key === 'properties') return _properties.length ? _properties : def;
  if (key === 'developers') return _developers.length ? _developers : def;
  if (key === 'events') return _events.length ? _events : def;
  if (key === 'route') return _route;
  if (key === 'clients') {
    const saved = localStorage.getItem('clients');
    if (saved) {
      try {
        const clients = JSON.parse(saved);
        console.log('📂 Клиенты загружены из localStorage:', clients.length, 'шт.');
        return clients;
      } catch (e) {
        console.error('❌ Ошибка загрузки клиентов из localStorage:', e);
        return def;
      }
    }
    return def;
  }
  return def;
}
function save(key, val) {
  if (key === 'route') { localStorage.setItem('route', JSON.stringify(val)); _route = val; }
  else if (key === 'clients') { 
    localStorage.setItem('clients', JSON.stringify(val)); 
    console.log('💾 Клиенты сохранены в localStorage:', val.length, 'шт.');
  }
  else if (key === 'properties') { 
    localStorage.setItem('properties', JSON.stringify(val)); 
    _properties = val; 
  }
  else if (key === 'users') { 
    localStorage.setItem('users', JSON.stringify(val)); 
    _users = val; 
  }
  else if (key === 'events') { 
    localStorage.setItem('events', JSON.stringify(val)); 
    _events = val; 
  }
  else if (key === 'developers') { 
    localStorage.setItem('developers', JSON.stringify(val)); 
    _developers = val; 
  }
  else {
    // Для всех остальных ключей сохраняем в localStorage
    localStorage.setItem(key, JSON.stringify(val));
    console.log('💾 Данные сохранены в localStorage:', key);
  }
}
function savePropertiesToLocal() { localStorage.setItem('localProperties', JSON.stringify(_properties)); }
function loadPropertiesFromLocal() {
  const saved = localStorage.getItem('localProperties');
  if (saved) { try { _properties = JSON.parse(saved); } catch (e) { _properties = []; } }
}

export async function initData() { await loadAllFromPB(); }

window._users = _users;
window._properties = _properties;
window._developers = _developers;
window._events = _events;
window._route = _route;
window.DISTRICTS = DISTRICTS;
window.load = load;
window.save = save;
window.savePropertiesToLocal = savePropertiesToLocal;
window.loadPropertiesFromLocal = loadPropertiesFromLocal;
window.loadAllFromPB = loadAllFromPB;   // ← теперь доступна глобально