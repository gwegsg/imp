let ymapInst = null;
let ymapPlacemarks = [];
let ymapRouteLine = null;
let ymapReady = false;
let ymapLoadingPromise = null;

// Глобальные переменные для управления баллунами
let balloonCloseTimer = null;
let currentBalloonElement = null;
let isMouseOverBalloon = false; // Флаг для отслеживания состояния курсора
let lastMouseEvent = 0; // Для debouncing

let currentFilter = {
  type: 'house', mark: 'all', district: 'all', street: 'all',
  sqMin: '', sqMax: '', priceMin: '', priceMax: '',
  mortgage: 'all', secondary: 'all', seller: 'all'
};
let filtersActive = false;

function loadYandexMapAPI() {
  if (ymapLoadingPromise) return ymapLoadingPromise;
  ymapLoadingPromise = new Promise((resolve, reject) => {
    if (window.ymaps) { ymapReady = true; resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://api-maps.yandex.ru/2.1/?apikey=94c58d43-b97b-429a-86eb-52c377ae0d56&lang=ru_RU';
    script.onload = () => window.ymaps.ready(() => { ymapReady = true; resolve(); });
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return ymapLoadingPromise;
}

// Функция для принудительного применения стилей к баллунам (глобальная)
function forceBalloonStyles() {
  console.log('🎨 forceBalloonStyles called');
  const styleId = 'ymaps-balloon-styles';
  let styleEl = document.getElementById(styleId);
  if (!styleEl) {
    console.log('📝 Creating new style element');
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  } else {
    console.log('📝 Using existing style element');
  }
  
  styleEl.textContent = `
    /* Повышенная специфичность для гарантии применения стилей */
    div.ymaps-b-balloon {
      border-radius: 18px !important;
      overflow: hidden !important;
      box-shadow: 0 8px 28px rgba(0,0,0,0.15) !important;
      background: transparent !important;
    }
    div.ymaps-b-balloon__content {
      padding: 0 !important;
      background: rgba(255, 255, 255, 0.75) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
      border-radius: 18px !important;
      text-align: center !important;
    }
    div.ymaps-b-balloon__close {
      display: none !important;
    }
    .ymaps-popup-close {
      position: absolute !important;
      top: 8px !important;
      right: 8px !important;
      z-index: 9999 !important;
      width: 24px !important;
      height: 24px !important;
      background: rgba(0,0,0,0.4) !important;
      backdrop-filter: blur(4px) !important;
      border: none !important;
      border-radius: 50% !important;
      color: #fff !important;
      font-size: 14px !important;
      line-height: 24px !important;
      text-align: center !important;
      cursor: pointer !important;
      transition: background 0.2s !important;
      font-family: sans-serif !important;
    }
    .ymaps-popup-close:hover { 
      background: rgba(0,0,0,0.7) !important; 
    }
    .ymaps-popup {
      font-family: 'Manrope', sans-serif !important;
      min-width: 220px !important;
      max-width: 260px !important;
      padding: 0 !important;
      background: transparent !important;
      border-radius: 18px !important;
      position: relative !important;
      margin: 0 !important;
      box-sizing: border-box !important;
    }
    .ymaps-popup-photo {
      width: 100% !important;
      height: 110px !important;
      object-fit: cover !important;
      display: block !important;
      border-radius: 18px 18px 0 0 !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    .ymaps-popup-addr {
      font-weight: 700 !important;
      font-size: 14px !important;
      margin: 10px 12px 3px !important;
      color: #1A1916 !important;
      line-height: 1.3 !important;
    }
    .ymaps-popup-district {
      font-size: 11px !important;
      color: #6B6860 !important;
      margin: 0 12px 6px !important;
      line-height: 1.3 !important;
    }
    .ymaps-popup-price {
      font-size: 16px !important;
      font-weight: 700 !important;
      color: #1B4F8A !important;
      margin: 0 12px 6px !important;
      line-height: 1.3 !important;
    }
    .ymaps-popup-meta {
      font-size: 11px !important;
      color: #6B6860 !important;
      margin: 0 12px 8px !important;
      line-height: 1.3 !important;
    }
    .ymaps-popup-btn {
      display: block !important;
      width: calc(100% - 24px) !important;
      margin: 6px 12px !important;
      padding: 8px 0 !important;
      border: none !important;
      border-radius: 12px !important;
      font-size: 12px !important;
      font-weight: 700 !important;
      cursor: pointer !important;
      font-family: 'Manrope', sans-serif !important;
      transition: all 0.2s !important;
      text-align: center !important;
      text-decoration: none !important;
      box-sizing: border-box !important;
    }
    .ymaps-popup-btn.primary {
      background: rgba(27, 79, 138, 0.85) !important;
      backdrop-filter: blur(4px) !important;
      color: #fff !important;
    }
    .ymaps-popup-btn.primary:hover { 
      background: rgba(27, 79, 138, 1) !important; 
    }
    .ymaps-popup-btn.secondary {
      background: rgba(45, 122, 79, 0.85) !important;
      backdrop-filter: blur(4px) !important;
      color: #fff !important;
    }
    .ymaps-popup-btn.secondary:hover { 
      background: rgba(45, 122, 79, 1) !important; 
    }
  `;
}

async function initMap() {
  console.log('🗺️ initMap called');
  if (ymapInst) {
    console.log('⚠️ Map already initialized');
    return;
  }
  try { 
    console.log('📡 Loading Yandex Maps API...');
    await loadYandexMapAPI(); 
    console.log('✅ Yandex Maps API loaded');
  } catch (e) {
    console.error('❌ Failed to load Yandex Maps:', e);
    document.getElementById('map').innerHTML = `<div style="...">Карты недоступны</div>`;
    return;
  }
  console.log('🎯 Creating map instance');
  ymapInst = new ymaps.Map('map', { center: [47.14, 39.74], zoom: 12, controls: ['zoomControl','typeSelector','fullscreenControl'] });
  window.ymapInst = ymapInst; // Делаем доступным глобально
  console.log('✅ Карта создана и доступна глобально');
  
  console.log('🎨 Applying initial balloon styles');
  forceBalloonStyles();
  
  // Используем более простой подход без глобальных DOM обработчиков
  console.log('🖱️ Using Yandex Maps events approach');
  
  // Добавляем обработчик для принудительного применения стилей при открытии баллунов
  if (ymapInst) {
    console.log('📡 Adding global balloon open handler');
    ymapInst.events.add('balloonopen', function() {
      console.log('🎈 Global balloon open event triggered');
      setTimeout(forceBalloonStyles, 50);
      setTimeout(forceBalloonStyles, 200);
    });
  }
  console.log('📍 Rendering map pins');
  renderMapPins();
}

function getPinColor(prop) {
  if (prop.type === 'flat') return '#1B4F8A'; // Квартира - синий
  if (prop.type === 'house' || prop.type === 'townhouse') return '#2D7A4F'; // Частный дом - зеленый
  if (prop.type === 'land') return '#FF8C00'; // Земля - оранжевый
  return '#8B1A1A'; // Коммерция и остальные - красный
}
function pinSVG(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="28" viewBox="0 0 22 28"><path d="M11 0C4.925 0 0 4.925 0 11c0 8.25 11 17 11 17s11-8.75 11-17C22 4.925 17.075 0 11 0z" fill="${color}"/><circle cx="11" cy="11" r="4.5" fill="#fff"/></svg>`;
}

function renderMapPins() {
  console.log('🗺️ renderMapPins called');
  if (!ymapInst || !ymapReady) return;
  
  // САМЫЙ РАДИКАЛЬНЫЙ ПОДХОД - уничтожаем карту и создаем заново при фильтрации
  if (filtersActive) {
    console.log('🔥 RADICAL APPROACH - destroying and recreating map for filters...');
    try {
      // Сохраняем центр и зум
      const center = ymapInst.getCenter();
      const zoom = ymapInst.getZoom();
      
      // Уничтожаем старую карту
      ymapInst.destroy();
      ymapInst = null;
      ymapPlacemarks = [];
      
      console.log(`💥 Old map destroyed, center: [${center}], zoom: ${zoom}`);
      
      // Создаем новую карту
      setTimeout(() => {
        ymapInst = new ymaps.Map('map', { 
          center: center, 
          zoom: zoom, 
          controls: ['zoomControl','typeSelector','fullscreenControl'] 
        });
        console.log('🆕 New map created');
        
        // Применяем стили к новой карте
        forceBalloonStyles();
        
        // Продолжаем с созданием маркеров
        continueWithMarkers();
      }, 100);
      
      return; // Выходим, продолжим в continueWithMarkers
    } catch (e) {
      console.log('❌ Failed to destroy/recreate map:', e);
    }
  }
  
  continueWithMarkers();
}

function continueWithMarkers() {
  console.log('📍 Continuing with marker creation...');
  
  let props = window.load('properties', []);
  console.log(`📊 Total properties: ${props.length}`);
  
  if (filtersActive) {
    console.log('🔍 Filters active, applying...');
    console.log('📋 Current filter:', currentFilter);
    
    const originalCount = props.length;
    props = props.filter(p => {
      // Тип недвижимости
      if (currentFilter.type === 'house' && (p.type !== 'house' && p.type !== 'townhouse')) return false;
      if (currentFilter.type === 'flat' && p.type !== 'flat') return false;
      
      // Метки для домов
      if (currentFilter.type === 'house' && currentFilter.mark !== 'all') {
        if (currentFilter.mark === 'flag' && !p.flag) return false;
        if (currentFilter.mark === 'facade' && !p.facade) return false;
      }
      
      // Район
      if (currentFilter.district !== 'all' && p.district !== currentFilter.district) return false;
      
      // Улица
      if (currentFilter.street !== 'all' && p.street !== currentFilter.street) return false;
      
      // Площадь
      const sq = parseFloat(p.sq) || 0;
      if (currentFilter.sqMin && sq < parseFloat(currentFilter.sqMin)) return false;
      if (currentFilter.sqMax && sq > parseFloat(currentFilter.sqMax)) return false;
      
      // Цена
      const price = parseFloat(p.price) || 0;
      if (currentFilter.priceMin && price < parseFloat(currentFilter.priceMin)) return false;
      if (currentFilter.priceMax && price > parseFloat(currentFilter.priceMax)) return false;
      
      // Ипотека
      if (currentFilter.mortgage === 'yes' && !p.mortgage) return false;
      if (currentFilter.mortgage === 'no' && p.mortgage) return false;
      
      // Тип жилья
      if (currentFilter.secondary === 'secondary' && !p.secondary) return false;
      if (currentFilter.secondary === 'new' && p.secondary) return false;
      
      // Продавец
      if (currentFilter.seller !== 'all' && p.seller !== currentFilter.seller) return false;
      
      return true;
    });
    console.log(`📊 Filtered properties: ${props.length} (from ${originalCount})`);
  } else {
    console.log('🔍 No filters active, showing all properties');
  }
  console.log(`📍 Creating markers for ${props.length} properties...`);
  let markersCreated = 0;
  props.forEach(p => {
    if (!p.lat || !p.lng) {
      console.log(`⚠️ Property ${p.id} missing coordinates, skipping`);
      return;
    }
    console.log(`🎯 Creating marker for property ${p.id} (${p.street}, ${p.house}) at coords [${p.lat}, ${p.lng}]`);
    const color = getPinColor(p);
    const priceStr = new Intl.NumberFormat('ru-RU').format(p.price) + ' ₽';
    const photoHtml = p.photos && p.photos.length ? `<img class="ymaps-popup-photo" src="${p.photos[0]}" alt="photo">` : '';
    const balloon = `<div class="ymaps-popup" id="balloon-${p.id}">
      <!-- кастомный крестик поверх фото -->
      <button class="ymaps-popup-close" data-action="close">✕</button>
      ${photoHtml}
      <div class="ymaps-popup-addr">${p.street}, ${p.house}</div>
      <div class="ymaps-popup-district">${p.district}, ${p.city}</div>
      <div class="ymaps-popup-price">${priceStr}</div>
      <div class="ymaps-popup-meta">${p.sq} м² · ${window.typeLabel(p.type)}</div>
      <button class="ymaps-popup-btn primary" onclick="openDetail('${p.id}')">Открыть карточку →</button>
      <button class="ymaps-popup-btn secondary" onclick="addToRoute('${p.id}')">+ В маршрут</button>
    </div>`;

    const pm = new ymaps.Placemark([p.lat, p.lng], {
      balloonContent: balloon,
      hintContent: `${p.street}, ${p.house} — ${priceStr}`
    }, {
      iconLayout: 'default#imageWithContent',
      iconImageHref: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pinSVG(color)),
      iconImageSize: [22, 28],
      iconImageOffset: [-11, -28],
      balloonCloseButton: false   // отключаем встроенный крестик, у нас свой
    });

    // Обработчик открытия баллуна с добавлением кликов на крестик
    pm.events.add('balloonopen', function(e) {
      console.log('🎈 Balloon opened - adding close handler');
      
      // Принудительно применяем стили при открытии
      setTimeout(forceBalloonStyles, 50);
      setTimeout(forceBalloonStyles, 200);
      
      // Добавляем обработчик клика на крестик после открытия баллуна
      setTimeout(() => {
        const closeBtn = document.querySelector('.ymaps-popup-close[data-action="close"]');
        if (closeBtn) {
          console.log('✅ Found close button, adding click handler');
          closeBtn.addEventListener('click', function(e) {
            console.log('🚫 Close button clicked!');
            e.stopPropagation();
            e.preventDefault();
            
            // Пробуем разные способы закрытия
            try {
              // Способ 1: закрытие через placemark
              pm.balloon.close();
              console.log('✅ Closed via placemark');
            } catch (e1) {
              console.log('❌ Placemark close failed:', e1);
              try {
                // Способ 2: закрытие через карту
                window.ymapInst.balloon.close();
                console.log('✅ Closed via map');
              } catch (e2) {
                console.log('❌ Map close failed:', e2);
                try {
                  // Способ 3: скрытие через DOM
                  const balloon = document.querySelector('.ymaps-b-balloon');
                  if (balloon) {
                    balloon.style.display = 'none';
                    console.log('✅ Hidden via DOM');
                  }
                } catch (e3) {
                  console.log('❌ DOM hide failed:', e3);
                }
              }
            }
            return false;
          });
        } else {
          console.log('❌ Close button not found');
        }
      }, 100);
    });

    ymapInst.geoObjects.add(pm);
    ymapPlacemarks.push(pm);
    markersCreated++;
    console.log(`✅ Marker ${p.id} added to map`);
  });
  console.log(`📍 Total markers created and added: ${markersCreated}`);
  
  // Обновление карты
  if (ymapInst) {
    try {
      ymapInst.container.fitToViewport();
      console.log('🔄 Map viewport updated');
      
      setTimeout(() => {
        if (markersCreated > 0) {
          // Автоматически центрируем карту на маркерах
          try {
            const bounds = ymapInst.geoObjects.getBounds();
            if (bounds) {
              ymapInst.setBounds(bounds, {
                checkZoomRange: true,
                zoomMargin: 50  // отступ от краев
              });
              console.log('🔄 Map auto-centered on filtered markers with bounds:', bounds);
            }
          } catch (e) {
            console.log('❌ Failed to auto-center map:', e);
            // Запасной вариант - просто обновляем viewport
            ymapInst.container.fitToViewport();
          }
        } else {
          // Если нет маркеров, показываем сообщение и центрируем на городе
          console.log('📍 No markers found, showing default city view');
          ymapInst.setCenter([47.14, 39.74], 12);
          window.toast('По заданным фильтрам ничего не найдено');
        }
      }, 200);
    } catch (e) {
      console.log('❌ Failed to update map:', e);
    }
  }
  
  setTimeout(() => {
    const actualMarkers = ymapInst.geoObjects.getLength();
    console.log(`📊 Actual markers on map: ${actualMarkers}`);
  }, 300);
  
  updateMapStats();
}

function addSinglePin(p) {
  if (!ymapInst || !ymapReady || !p.lat || !p.lng) return;
  const color = getPinColor(p);
  const priceStr = new Intl.NumberFormat('ru-RU').format(p.price) + ' ₽';
  const photoHtml = p.photos && p.photos.length ? `<img class="ymaps-popup-photo" src="${p.photos[0]}" alt="photo">` : '';
  const balloon = `<div class="ymaps-popup" id="balloon-${p.id}">
      <!-- кастомный крестик поверх фото -->
      <button class="ymaps-popup-close" data-action="close">✕</button>
      ${photoHtml}
      <div class="ymaps-popup-addr">${p.street}, ${p.house}</div>
      <div class="ymaps-popup-district">${p.district}, ${p.city}</div>
      <div class="ymaps-popup-price">${priceStr}</div>
      <div class="ymaps-popup-meta">${p.sq} м² · ${window.typeLabel(p.type)}</div>
      <button class="ymaps-popup-btn primary" onclick="openDetail('${p.id}')">Открыть карточку →</button>
      <button class="ymaps-popup-btn secondary" onclick="addToRoute('${p.id}')">+ В маршрут</button>
    </div>`;
  
  const pm = new ymaps.Placemark([p.lat, p.lng], {
    balloonContent: balloon,
    hintContent: `${p.street}, ${p.house} — ${priceStr}`
  }, {
    iconLayout: 'default#imageWithContent',
    iconImageHref: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pinSVG(color)),
    iconImageSize: [22, 28],
    iconImageOffset: [-11, -28],
    balloonCloseButton: false   // отключаем встроенный крестик, у нас свой
  });
  
  ymapInst.geoObjects.add(pm);
  ymapPlacemarks.push(pm);
  ymapInst.panTo([p.lat, p.lng], { flying: true });
  updateMapStats();
}

function updateMapStats() {
  const props = window.load('properties', []);
  const today = new Date().toISOString().split('T')[0];
  const todayCount = props.filter(p => p.date === today).length;
  const avgPrice = props.length
    ? Math.round(props.reduce((s, p) => s + (p.price || 0), 0) / props.length / 100000) / 10
    : 0;
  document.getElementById('mapStats').innerHTML = `
    <div class="map-stat"><div class="map-stat-num">${props.length}</div><div class="map-stat-lbl">Объектов</div></div>
    <div class="map-stat"><div class="map-stat-num">${todayCount}</div><div class="map-stat-lbl">Сегодня</div></div>
    <div class="map-stat"><div class="map-stat-num">${avgPrice} млн</div><div class="map-stat-lbl">Ср. цена</div></div>
  `;
}

let geocodeTimer = null;
function scheduleGeocode() { clearTimeout(geocodeTimer); geocodeTimer = setTimeout(geocodeAddress, 800); }
async function geocodeAddress() {
  if (!ymapReady) { try { await loadYandexMapAPI(); } catch(e) { return; } }
  
  // Проверяем существование обязательных элементов
  const cityEl = document.getElementById('propCity');
  const streetEl = document.getElementById('propStreet');
  const houseEl = document.getElementById('propHouse');
  const statusEl = document.getElementById('geocodeStatus');
  const latEl = document.getElementById('propLat');
  const lngEl = document.getElementById('propLng');
  // Опциональные элементы (могут отсутствовать в некоторых формах)
  const latManualEl = document.getElementById('propLatManual');
  const lngManualEl = document.getElementById('propLngManual');
  
  if (!cityEl || !streetEl || !houseEl || !statusEl || !latEl || !lngEl) {
    console.warn('⚠️ Некоторые обязательные элементы для геокодинга не найдены');
    return;
  }
  
  const city = cityEl.value;
  const street = streetEl.value.trim();
  const house = houseEl.value.trim();
  
  if (!street) return;
  
  const query = `${city}, ${street}${house ? ', ' + house : ''}`;
  statusEl.innerHTML = '<span class="status-icon">⏳</span><span class="status-text">Определяем...</span>';
  statusEl.className = 'geocode-status loading';
  
  try {
    const res = await ymaps.geocode(query, { results: 1, kind: 'house' });
    const first = res.geoObjects.get(0);
    if (first) {
      const coords = first.geometry.getCoordinates();
      latEl.value = coords[0];
      lngEl.value = coords[1];
      // Устанавливаем значения только если опциональные элементы существуют
      if (latManualEl) latManualEl.value = coords[0].toFixed(5);
      if (lngManualEl) lngManualEl.value = coords[1].toFixed(5);
      statusEl.innerHTML = '<span class="status-icon">✅</span><span class="status-text">' + first.getAddressLine() + '</span>';
      statusEl.className = 'geocode-status';
    } else {
      statusEl.innerHTML = '<span class="status-icon">⚠</span><span class="status-text">Адрес не найден</span>';
      statusEl.className = 'geocode-status error';
    }
  } catch (e) { 
    console.error('Ошибка геокодинга:', e);
    statusEl.innerHTML = '<span class="status-icon">⚠</span><span class="status-text">Ошибка геокодинга</span>';
    statusEl.className = 'geocode-status error'; 
  }
}

async function getCityByCoords(lat, lng) {
  console.log('🔍 Определение города по координатам:', lat, lng);
  if (!ymapReady) {
    console.warn('⚠️ Yandex Maps API не готов');
    return null;
  }
  try {
    const res = await ymaps.geocode([lat, lng], { kind: 'locality', results: 1 });
    console.log('📍 Результат геокодинга города:', res);
    const first = res.geoObjects.get(0);
    if (first) {
      const address = first.getAddressLine();
      console.log('🏠 Адрес от Yandex:', address);
      
      // Проверяем что адрес находится в Ростовской области
      if (!address.includes('Ростовская область')) {
        console.log('❌ Адрес вне Ростовской области:', address);
        return null;
      }
      
      // Проверяем все города
      for (const city of Object.keys(window.DISTRICTS)) {
        if (address.includes(city)) {
          console.log('✅ Найден город:', city);
          return city;
        }
      }
      
      // Проверяем прочие населенные пункты
      for (const city of ['Красный Сад', 'Кулешовка', 'Донская Чаша']) {
        if (address.includes(city)) {
          console.log('✅ Найден прочий населенный пункт:', city);
          return city; // Возвращаем реальное название города
        }
      }
      console.log('❌ Город не найден в адресе:', address);
    }
  } catch (e) { 
    console.error('❌ Ошибка определения города:', e); 
  }
  return null;
}

async function getDistrictByCoords(lat, lng) {
  console.log('🔍 Определение района по координатам:', lat, lng);
  if (!ymapReady) {
    console.warn('⚠️ Yandex Maps API не готов');
    return null;
  }
  try {
    const res = await ymaps.geocode([lat, lng], { kind: 'district', results: 1 });
    console.log('📍 Результат геокодинга района:', res);
    
    // Проверяем разные способы получения результата
    let first = null;
    if (res.geoObjects && res.geoObjects.getLength && res.geoObjects.getLength() > 0) {
      first = res.geoObjects.get(0);
    } else if (res.geoObjects && res.geoObjects.length > 0) {
      first = res.geoObjects[0];
    }
    
    console.log('🎯 Первый объект:', first);
    
    if (first) {
      const address = first.getAddressLine();
      console.log('🏠 Адрес от Yandex:', address);
      
      // Проверяем что адрес находится в Ростовской области
      if (!address.includes('Ростовская область')) {
        console.log('❌ Адрес вне Ростовской области:', address);
        return null;
      }
      
      // Проверяем все города и их районы
      for (const [city, districts] of Object.entries(window.DISTRICTS)) {
        if (districts.length === 0) continue; // Пропускаем города без районов
        
        // Сначала проверяем есть ли название города в адресе
        if (address.includes(city)) {
          console.log('🏙️ Найден город в адресе:', city);
          // Ищем район в адресе
          for (const district of districts) {
            if (address.includes(district)) {
              console.log('✅ Найден район:', district);
              return district;
            }
          }
          console.log('❌ Районы города не найдены в адресе:', districts);
        }
      }
      
      // Если район не найден, пробуем определить город для "Прочее"
      for (const city of ['Красный Сад', 'Кулешовка', 'Донская Чаша']) {
        if (address.includes(city)) {
          console.log('✅ Найден прочий населенный пункт:', city, '→ Центральный район');
          return 'Центральный'; // Для этих населенных пунктов возвращаем центральный район
        }
      }
      console.log('❌ Район не найден в адресе:', address);
    } else {
      console.log('❌ Не получен результат от Yandex API');
    }
  } catch (e) { 
    console.error('❌ Ошибка определения района:', e); 
  }
  return null;
}

function initFilterPanel() {
  const districts = window.DISTRICTS['Батайск'];
  const streets = [...new Set(window._properties.map(p => p.street))].sort();
  const districtOptions = '<option value="all">Все районы</option>' + districts.map(d => `<option value="${d}">${d}</option>`).join('');
  const streetOptions = '<option value="all">Все улицы</option>' + streets.map(s => `<option value="${s}">${s}</option>`).join('');
  const commonHTML = `
    <div class="form-row">
      <label>Район</label>
      <select id="fDistrict">${districtOptions}</select>
    </div>
    <div class="form-row">
      <label>Улица</label>
      <select id="fStreet">${streetOptions}</select>
    </div>
    <div class="form-row-2">
      <div class="form-row" style="margin-bottom:0">
        <label>Площадь от (м²)</label>
        <input type="number" id="fSqMin" placeholder="0">
      </div>
      <div class="form-row" style="margin-bottom:0">
        <label>до (м²)</label>
        <input type="number" id="fSqMax" placeholder="1000">
      </div>
    </div>
    <div class="form-row-2">
      <div class="form-row" style="margin-bottom:0">
        <label>Цена от (₽)</label>
        <input type="number" id="fPriceMin" placeholder="0">
      </div>
      <div class="form-row" style="margin-bottom:0">
        <label>до (₽)</label>
        <input type="number" id="fPriceMax" placeholder="100000000">
      </div>
    </div>
    <div class="form-row">
      <label>Ипотека</label>
      <select id="fMortgage">
        <option value="all">Не важно</option>
        <option value="yes">✅ Возможна</option>
        <option value="no">❌ Нет</option>
      </select>
    </div>
    <div class="form-row">
      <label>Тип жилья</label>
      <select id="fSecondary">
        <option value="all">Все</option>
        <option value="secondary">Вторичное</option>
        <option value="new">Первичное / Новостройка</option>
      </select>
    </div>
    <div class="form-row">
      <label>Продавец</label>
      <select id="fSeller">
        <option value="all">Все</option>
        <option value="owner">Владелец</option>
        <option value="developer">Застройщик</option>
      </select>
    </div>
  `;
  document.getElementById('commonFilters').innerHTML = commonHTML;
  restoreFilterValues();
}
function switchFilterTab(type) {
  currentFilter.type = type;
  document.getElementById('filterTabHouse').classList.toggle('active', type === 'house');
  document.getElementById('filterTabFlat').classList.toggle('active', type === 'flat');
  const houseMarkDiv = document.getElementById('filterContentHouse');
  if (houseMarkDiv) houseMarkDiv.style.display = type === 'house' ? '' : 'none';
}
function restoreFilterValues() {
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  const t = currentFilter;
  setVal('fHouseMark', t.mark); setVal('fDistrict', t.district); setVal('fStreet', t.street);
  setVal('fSqMin', t.sqMin); setVal('fSqMax', t.sqMax); setVal('fPriceMin', t.priceMin);
  setVal('fPriceMax', t.priceMax); setVal('fMortgage', t.mortgage); setVal('fSecondary', t.secondary);
  setVal('fSeller', t.seller);
}
function applyFilters() {
  console.log('🔍 applyFilters called');
  currentFilter.mark = document.getElementById('fHouseMark')?.value || 'all';
  currentFilter.district = document.getElementById('fDistrict')?.value || 'all';
  currentFilter.street = document.getElementById('fStreet')?.value || 'all';
  currentFilter.sqMin = document.getElementById('fSqMin')?.value || '';
  currentFilter.sqMax = document.getElementById('fSqMax')?.value || '';
  currentFilter.priceMin = document.getElementById('fPriceMin')?.value || '';
  currentFilter.priceMax = document.getElementById('fPriceMax')?.value || '';
  currentFilter.mortgage = document.getElementById('fMortgage')?.value || 'all';
  currentFilter.secondary = document.getElementById('fSecondary')?.value || 'all';
  currentFilter.seller = document.getElementById('fSeller')?.value || 'all';
  filtersActive = true;
  console.log('✅ Filters applied:', currentFilter);
  window.closeModal('filterPanel');
  renderMapPins();
}
function resetFilters() {
  console.log('🔄 resetFilters called');
  currentFilter = { type: 'house', mark: 'all', district: 'all', street: 'all', sqMin:'', sqMax:'', priceMin:'', priceMax:'', mortgage:'all', secondary:'all', seller:'all' };
  filtersActive = false;
  console.log('✅ Filters reset, showing all properties');
  renderMapPins();
  window.toast('Фильтры сброшены');
}

// Простая функция только для закрытия по крестику
window.closeBalloon = function() {
  console.log('🚫 closeBalloon called');
  try {
    if (window.ymapInst) {
      window.ymapInst.balloon.close();
      console.log('✅ Balloon closed');
    }
  } catch (e) {
    console.log('❌ Close failed:', e);
  }
};

// Глобальная функция для принудительного применения стилей баллунов
window.forceBalloonStyles = forceBalloonStyles;

window.ymapInst = ymapInst;
window.renderMapPins = renderMapPins;
window.addSinglePin = addSinglePin;
window.initMap = initMap;
window.initFilterPanel = initFilterPanel;
window.switchFilterTab = switchFilterTab;
window.applyFilters = applyFilters;
window.resetFilters = resetFilters;
window.scheduleGeocode = scheduleGeocode;
window.geocodeAddress = geocodeAddress;
window.getDistrictByCoords = getDistrictByCoords;
window.getCityByCoords = getCityByCoords;