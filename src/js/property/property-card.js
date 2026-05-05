function typeLabel(t) { return { house:'Частный дом', flat:'Квартира', townhouse:'Таунхаус', land:'Участок' }[t] || t; }
function typeIcon(t) { return { house:'🏠', flat:'🏢', townhouse:'🏡', land:'🌿' }[t] || '🏠'; }
function fmtPrice(p) { return new Intl.NumberFormat('ru-RU').format(p) + ' ₽'; }
let allCardsFilter = 'all', allCardsSort = '';
let distCardsFilter = 'all';

function makeCard(p, showActions) {
  const sqm = p.sq ? Math.round(p.price / p.sq) : 0;
  const badges = [];
  if (!p.secondary) badges.push('<span class="card-badge badge-new">Новостройка</span>');
  else badges.push('<span class="card-badge badge-sec">Вторичное</span>');
  if (p.seller === 'developer') badges.push('<span class="card-badge badge-dev">Застройщик</span>');
  if (p.mortgage) badges.push('<span class="card-badge badge-mortgage">Ипотека</span>');

  const corner = p.flag
    ? `<div class="card-flag" title="Флажок">🚩</div>`
    : p.facade
    ? `<div class="card-facade-icon" title="Фасадник"></div>`
    : '';

  let imgContent;
  if (p.photos && p.photos.length) {
    imgContent = `<img src="${p.photos[0]}" alt="" loading="lazy" onerror="this.style.display='none'">`;
    if (p.photos.length > 1) imgContent += `<div class="card-photo-count">📷 ${p.photos.length}</div>`;
  } else {
    imgContent = `<div class="card-img-placeholder">${typeIcon(p.type)}</div>`;
  }

  const shortDesc = p.desc ? p.desc.substring(0, 80) + (p.desc.length > 80 ? '...' : '') : '';

  const actions = showActions
    ? `<div class="card-actions">
        <div class="card-action edit" onclick="event.stopPropagation();editProp('${p.id}')" title="Редактировать">✎</div>
        <div class="card-action del" onclick="event.stopPropagation();deleteProp('${p.id}')" title="Удалить">✕</div>
      </div>`
    : '';

  return `<div class="prop-card" onclick="openDetail('${p.id}')">
    <div class="card-img">
      ${imgContent}
      <div class="card-badges">${badges.join('')}</div>
      ${corner}
    </div>
    <div class="card-body">
      <div class="card-addr">${p.street}, ${p.house}</div>
      <div class="card-district">${p.district}, ${p.city}</div>
      <div class="card-price">${fmtPrice(p.price)}</div>
      <div class="card-sqm">
        ${p.sq} м²
        ${sqm ? `<span class="sqm-sep">·</span> ${fmtPrice(sqm)}/м²` : ''}
        ${p.mortgage ? '<span style="font-size:9px;background:var(--green-bg);color:var(--green);padding:1px 5px;border-radius:20px;font-weight:700">Ипотека</span>' : ''}
      </div>
      ${shortDesc ? `<div class="card-desc">${shortDesc}</div>` : ''}
    </div>
    <div class="card-footer">
      <div class="card-agent">${p.date}<br><strong>${p.addedBy || '—'}</strong></div>
      ${actions}
    </div>
  </div>`;
}

function applyFilter(arr, filter) {
  if (filter === 'house') return arr.filter(p => p.type === 'house' || p.type === 'townhouse');
  if (filter === 'flat') return arr.filter(p => p.type === 'flat');
  if (filter === 'mortgage') return arr.filter(p => p.mortgage);
  if (filter === 'new') return arr.filter(p => !p.secondary);
  return arr;
}

// Глобальные переменные для фильтров
let currentFilters = {
  search: '',
  type: '',
  priceMin: 0,
  priceMax: Infinity,
  mortgage: false,
  new: false,
  houseType: false,
  facadeType: false,
  sort: ''
};

// Функция быстрого поиска
function applyQuickSearch() {
  const searchTerm = document.getElementById('propertySearch')?.value.toLowerCase().trim() || '';
  currentFilters.search = searchTerm;
  applyModalFiltersInternal();
}

// Функция переключения выпадающего списка фильтров
function toggleFilterDropdown() {
  const dropdown = document.querySelector('.filter-dropdown');
  const dropdownContent = document.getElementById('filterDropdown');
  
  if (dropdown.classList.contains('active')) {
    dropdown.classList.remove('active');
  } else {
    // Закрываем другие выпадающие списки
    document.querySelectorAll('.filter-dropdown.active').forEach(d => {
      d.classList.remove('active');
    });
    
    dropdown.classList.add('active');
    
    // Закрываем при клике вне элемента
    setTimeout(() => {
      document.addEventListener('click', closeFilterDropdownOutside);
    }, 100);
  }
}

// Функция закрытия выпадающего списка при клике вне
function closeFilterDropdownOutside(event) {
  const dropdown = document.querySelector('.filter-dropdown');
  if (!dropdown.contains(event.target)) {
    dropdown.classList.remove('active');
    document.removeEventListener('click', closeFilterDropdownOutside);
  }
}

// Функция применения быстрых фильтров из выпадающего списка
function applyQuickFilters() {
  // Сохраняем значения фильтров
  const typeValue = document.getElementById('modalType').value || '';
  currentFilters.type = typeValue;
  currentFilters.priceMin = parseFloat(document.getElementById('modalPriceMin').value) || 0;
  currentFilters.priceMax = parseFloat(document.getElementById('modalPriceMax').value) || Infinity;
  currentFilters.mortgage = document.getElementById('modalMortgage').checked || false;
  currentFilters.new = document.getElementById('modalNew').checked || false;
  currentFilters.houseType = document.getElementById('modalHouseType').checked || false;
  currentFilters.facadeType = document.getElementById('modalFacadeType').checked || false;
  currentFilters.sort = document.getElementById('modalSort').value || '';
  
  // Показываем/скрываем фильтры флажок и фасадник
  const houseTypeFilter = document.getElementById('houseTypeFilter');
  const facadeTypeFilter = document.getElementById('facadeTypeFilter');
  if (typeValue === 'house' || typeValue === 'townhouse') {
    houseTypeFilter.style.display = 'flex';
    facadeTypeFilter.style.display = 'flex';
  } else {
    houseTypeFilter.style.display = 'none';
    facadeTypeFilter.style.display = 'none';
    document.getElementById('modalHouseType').checked = false;
    document.getElementById('modalFacadeType').checked = false;
    currentFilters.houseType = false;
    currentFilters.facadeType = false;
  }
  
  // Применяем фильтры
  applyModalFiltersInternal();
}

// Функция применения фильтров из модального окна
function applyModalFilters() {
  // Сохраняем значения фильтров (поиск остается как есть из поля в view-filters)
  currentFilters.type = document.getElementById('modalType').value || '';
  currentFilters.priceMin = parseFloat(document.getElementById('modalPriceMin').value) || 0;
  currentFilters.priceMax = parseFloat(document.getElementById('modalPriceMax').value) || Infinity;
  currentFilters.mortgage = document.getElementById('modalMortgage').checked || false;
  currentFilters.new = document.getElementById('modalNew').checked || false;
  currentFilters.sort = document.getElementById('modalSort').value || '';
  
  // Применяем фильтры
  applyModalFiltersInternal();
  
  // Закрываем модальное окно
  closeFilterModal();
}

// Внутренняя функция применения фильтров
function applyModalFiltersInternal() {
  const props = load('properties', []);
  const grid = document.getElementById('allGrid');
  
  if (!grid) return;
  
  // Применяем фильтры
  let filteredProps = props.filter(p => {
    // Поиск по тексту
    if (currentFilters.search) {
      const matchesSearch = 
        (p.street && p.street.toLowerCase().includes(currentFilters.search)) ||
        (p.house && p.house.toLowerCase().includes(currentFilters.search)) ||
        (p.district && p.district.toLowerCase().includes(currentFilters.search)) ||
        (p.city && p.city.toLowerCase().includes(currentFilters.search)) ||
        (p.addedBy && p.addedBy.toLowerCase().includes(currentFilters.search));
      if (!matchesSearch) return false;
    }
    
    // Фильтр по типу
    if (currentFilters.type && p.type !== currentFilters.type) return false;
    
    // Фильтр по цене
    if (p.price < currentFilters.priceMin || p.price > currentFilters.priceMax) return false;
    
    // Быстрые фильтры
    if (currentFilters.mortgage && !p.mortgage) return false;
    if (currentFilters.new && p.secondary) return false;
    
    // Фильтр по типу дома (флажок/фасадник)
    if (currentFilters.houseType && !p.flag) return false;
    if (currentFilters.facadeType && !p.facade) return false;
    
    return true;
  });
  
  // Применяем сортировку
  if (currentFilters.sort) {
    switch (currentFilters.sort) {
      case 'price_asc':
        filteredProps.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        filteredProps.sort((a, b) => b.price - a.price);
        break;
      case 'sq_asc':
        filteredProps.sort((a, b) => (a.sq || 0) - (b.sq || 0));
        break;
      case 'sq_desc':
        filteredProps.sort((a, b) => (b.sq || 0) - (a.sq || 0));
        break;
      case 'date_new':
        filteredProps.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
        break;
    }
  }
  
  // Обновляем мета-информацию
  document.getElementById('allMeta').textContent = `${filteredProps.length} объектов · от всех агентов`;
  document.getElementById('badgeAll').textContent = props.length;
  
  // Отображаем результаты
  if (filteredProps.length === 0) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><p>Нет объектов по выбранным фильтрам</p></div>';
  } else {
    grid.innerHTML = filteredProps.map(p => makeCard(p, canEdit(p))).join('');
  }
}

// Функция сброса фильтров
function resetFilters() {
  // Сбрасываем глобальные фильтры
  currentFilters = {
    search: '',
    type: '',
    priceMin: 0,
    priceMax: Infinity,
    mortgage: false,
    new: false,
    houseType: false,
    facadeType: false,
    sort: ''
  };
  
  // Сбрасываем поля в view-filters
  document.getElementById('propertySearch').value = '';
  
  // Сбрасываем поля в выпадающем списке
  document.getElementById('modalType').value = '';
  document.getElementById('modalPriceMin').value = '';
  document.getElementById('modalPriceMax').value = '';
  document.getElementById('modalMortgage').checked = false;
  document.getElementById('modalNew').checked = false;
  document.getElementById('modalHouseType').checked = false;
  document.getElementById('modalFacadeType').checked = false;
  document.getElementById('modalSort').value = '';
  
  // Скрываем фильтры флажок и фасадник
  document.getElementById('houseTypeFilter').style.display = 'none';
  document.getElementById('facadeTypeFilter').style.display = 'none';
  
  // Закрываем выпадающий список
  document.querySelector('.filter-dropdown').classList.remove('active');
  
  // Применяем сброшенные фильтры
  applyModalFiltersInternal();
}

function renderAllCards() {
  // Применяем модальные фильтры
  applyModalFiltersInternal();
}

function renderDistrictCards() {
  let props = load('properties', []).filter(p =>
    p.city === window.currentDistCity && p.district === window.currentDistName
  );
  props = applyFilter(props, distCardsFilter);
  document.getElementById('distMeta').textContent = `${props.length} объектов`;
  const grid = document.getElementById('distGrid');
  if (!props.length) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🏘</div><p>В этом районе объектов нет. Добавьте первый!</p></div>';
    return;
  }
  grid.innerHTML = props.map(p => makeCard(p, canEdit(p))).join('');
}

function filterCards(f, btn) {
  allCardsFilter = f;
  document.querySelectorAll('#view-all .filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderAllCards();
}

function filterDistCards(f, btn) {
  distCardsFilter = f;
  document.querySelectorAll('#view-district .filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderDistrictCards();
}

function sortCards(s) { allCardsSort = s; renderAllCards(); }
function canEdit(p) {
  if (!window.currentUser) return false;
  if (window.currentUser.role === 'admin') return true;
  return p.userId === window.currentUser.id || p.userId === window.currentUser.pbId;
}
window.typeLabel = typeLabel;
window.typeIcon = typeIcon;
window.fmtPrice = fmtPrice;
window.makeCard = makeCard;
window.renderAllCards = renderAllCards;
window.renderDistrictCards = renderDistrictCards;
window.filterCards = filterCards;
window.filterDistCards = filterDistCards;
window.sortCards = sortCards;
window.canEdit = canEdit;
window.applyQuickSearch = applyQuickSearch;
window.toggleFilterDropdown = toggleFilterDropdown;
window.applyQuickFilters = applyQuickFilters;
window.resetFilters = resetFilters;