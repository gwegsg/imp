// Глобальные переменные теперь живут только в window
window._galleryPhotos = [];
window._galleryIdx = 0;

// Функция форматирования телефона
function formatPhoneNumber(phone) {
  if (!phone) return 'Телефон не указан';
  
  // Убираем все нецифровые символы
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Форматируем в формат +7 XXX XXX-XX-XX
  if (cleanPhone.length === 11 && cleanPhone.startsWith('7')) {
    return `+7 ${cleanPhone.substring(1, 4)} ${cleanPhone.substring(4, 7)}-${cleanPhone.substring(7, 9)}-${cleanPhone.substring(9, 11)}`;
  } else if (cleanPhone.length === 10) {
    return `+7 ${cleanPhone.substring(0, 3)} ${cleanPhone.substring(3, 6)}-${cleanPhone.substring(6, 8)}-${cleanPhone.substring(8, 10)}`;
  } else if (cleanPhone.length === 9) {
    return `8 ${cleanPhone.substring(0, 3)} ${cleanPhone.substring(3, 6)}-${cleanPhone.substring(6, 8)}-${cleanPhone.substring(8, 10)}`;
  }
  
  // Если не удалось отформатировать, возвращаем как есть
  return phone;
}

// Функция для меток типов недвижимости
function typeLabel(type) {
  const labels = {
    'flat': 'Квартира',
    'house': 'Дом',
    'apartment': 'Апартаменты',
    'studio': 'Студия',
    'penthouse': 'Пентхаус',
    'townhouse': 'Таунхаус',
    'cottage': 'Коттедж',
    'land': 'Земельный участок',
    'commercial': 'Коммерческая',
    'garage': 'Гараж'
  };
  return labels[type] || type;
}

function openDetail(id) {
  const props = load('properties', []);
  const p = props.find(x => x.id === id);
  if (!p) return;
  
  const sqm = p.sq ? Math.round(p.price / p.sq) : 0;
  document.getElementById('detailTitle').textContent = 'Детали объекта';

  // Напрямую записываем в глобальную переменную
  window._galleryPhotos = p.photos && p.photos.length ? p.photos : [];
  window._galleryIdx = 0;

  // Галерея
  let galleryHtml;
  if (window._galleryPhotos.length) {
    const thumbsHtml = window._galleryPhotos.length > 1
      ? `<div class="gallery-thumbs">${window._galleryPhotos.slice(0, 5).map((url, i) =>
          `<img class="gallery-thumb${i === 0 ? ' active' : ''}" src="${url}" onclick="galleryGo(${i})" onerror="this.style.display='none'">`
        ).join('')}</div>`
      : '';
    const navHtml = window._galleryPhotos.length > 1
      ? `<button class="gallery-nav prev" onclick="galleryGo(window._galleryIdx-1)">‹</button>
         <button class="gallery-nav next" onclick="galleryGo(window._galleryIdx+1)">›</button>
         <div class="gallery-counter" id="galleryCnt">1 / ${window._galleryPhotos.length}</div>`
      : '';
    galleryHtml = `<div class="detail-gallery">
      <img class="detail-gallery-main" id="galleryMain" src="${window._galleryPhotos[0]}" alt="" onclick="openLightbox(window._galleryIdx)" onerror="this.src=''">
      ${navHtml}
      ${thumbsHtml}
    </div>`;
  } else {
    galleryHtml = `<div class="detail-gallery detail-gallery-empty">
      <div class="detail-gallery-placeholder">Нет фотографий</div>
    </div>`;
  }

  // Шапка с ключевой информацией (компактно) - без адреса, он в сайдбаре
  const headerInfoHtml = `
    <div class="detail-header-info">
      <div class="detail-price">${fmtPrice(p.price)}</div>
      <div class="detail-meta">${p.sq} м² · ${sqm ? fmtPrice(sqm) + '/м²' : '—'} · ${p.secondary ? 'Вторичка' : 'Новостройка'}</div>
    </div>
  `;

  // Характеристики - компактная сетка без заголовка
  const specsHtml = `
    <div class="detail-section">
      <div class="detail-specs-grid">
        <div class="detail-spec-item">
          <span class="detail-spec-label">Тип</span>
          <span class="detail-spec-value">${typeLabel(p.type)}</span>
        </div>
        <div class="detail-spec-item">
          <span class="detail-spec-label">Район</span>
          <span class="detail-spec-value">${p.district}</span>
        </div>
        <div class="detail-spec-item">
          <span class="detail-spec-label">Продавец</span>
          <span class="detail-spec-value">${p.seller === 'owner' ? 'Владелец' : 'Застройщик'}</span>
        </div>
      </div>
    </div>
  `;

  // Опции - текстовые бейджи без иконок
  const optionsHtml = p.mortgage || p.flag || p.facade ? `
    <div class="detail-section">
      <div class="detail-options">
        ${p.mortgage ? '<span class="detail-option active">Ипотека</span>' : ''}
        ${p.flag ? '<span class="detail-option active">Флажок</span>' : ''}
        ${p.facade ? '<span class="detail-option active">Фасадник</span>' : ''}
      </div>
    </div>
  ` : '';

  // Адрес
  const addressLine = `${p.street}, ${p.house}${p.apartment ? ', кв. ' + p.apartment : ''}`;
  
  // Формируем блоки контактов отдельно
  const isOwner = p.seller === 'owner';
  const hasContacts = isOwner ? (p.owner || p.ownerPhone) : (p.dev || p.devPhone);
  
  const contactLabel = isOwner ? 'Владелец' : 'Застройщик';
  const contactName = isOwner 
    ? (p.owner || 'Имя не указано') 
    : (p.dev || 'Название не указано');
  const contactPhone = isOwner ? p.ownerPhone : p.devPhone;
  
  const sidebarHeaderHtml = hasContacts ? `
    <div class="detail-section detail-section-header">
      <div class="detail-address-block">
        <div class="detail-address-label">Адрес</div>
        <div class="detail-address-value">${addressLine}</div>
        <div class="detail-address-city">${p.city}</div>
      </div>
    </div>
    <div class="detail-section detail-section-contact-name">
      <div class="detail-contact-name-label">${contactLabel}</div>
      <div class="detail-contact-name-value">${contactName}</div>
    </div>
    <div class="detail-section detail-section-contact-phone">
      <div class="detail-contact-phone-value">${formatPhoneNumber(contactPhone)}</div>
    </div>
  ` : `
    <div class="detail-section detail-section-header">
      <div class="detail-address-block">
        <div class="detail-address-label">Адрес</div>
        <div class="detail-address-value">${addressLine}</div>
        <div class="detail-address-city">${p.city}</div>
      </div>
    </div>
  `;

  // Описание - компактно
  const descriptionHtml = p.desc ? `
    <div class="detail-section">
      <div class="detail-description">${p.desc}</div>
    </div>
  ` : '';

  // Комментарий (только для агентов)
  const commentHtml = p.comment ? `
    <div class="detail-section detail-section-comment">
      <div class="detail-comment-label">Комментарий агента</div>
      <div class="detail-comment-text">${p.comment}</div>
    </div>
  ` : '';

  document.getElementById('detailContent').innerHTML = `
    <div class="detail-layout">
      <div class="detail-main">
        ${galleryHtml}
        ${headerInfoHtml}
        ${specsHtml}
        ${optionsHtml}
      </div>
      <div class="detail-sidebar">
        ${sidebarHeaderHtml}
        ${descriptionHtml}
        ${commentHtml}
      </div>
    </div>
  `;

  const footer = document.getElementById('detailFooter');
  let btns = `<button class="btn btn-secondary" onclick="closeModal('detailModal')">Закрыть</button>
    <button class="btn btn-primary" onclick="addToRoute('${p.id}');closeModal('detailModal')">+ В маршрут</button>`;
  if (canEdit(p)) {
    btns += `<button class="btn btn-secondary" onclick="closeModal('detailModal');editProp('${p.id}')">Редактировать</button>
      <button class="btn btn-danger" onclick="closeModal('detailModal');deleteProp('${p.id}')">Удалить</button>`;
  }
  footer.innerHTML = btns;
  openModal('detailModal');
}

function galleryGo(idx) {
  if (!window._galleryPhotos.length) return;
  window._galleryIdx = ((idx % window._galleryPhotos.length) + window._galleryPhotos.length) % window._galleryPhotos.length;
  window._galleryIdx = window._galleryIdx;
  const main = document.getElementById('galleryMain');
  if (main) main.src = window._galleryPhotos[window._galleryIdx];
  const cnt = document.getElementById('galleryCnt');
  if (cnt) cnt.textContent = `${window._galleryIdx + 1} / ${window._galleryPhotos.length}`;
  document.querySelectorAll('.gallery-thumb').forEach((t, i) => t.classList.toggle('active', i === window._galleryIdx));
}

window.openDetail = openDetail;
window.galleryGo = galleryGo;
window.formatPhoneNumber = formatPhoneNumber;
window.typeLabel = typeLabel;