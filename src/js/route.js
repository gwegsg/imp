function addToRoute(propId) {
  const route = window.load('route', []);
  if (route.includes(propId)) { window.toast('Уже в маршруте', 'error'); return; }
  route.push(propId);
  window.save('route', route);
  renderRoute();
  window.toast('Добавлено в маршрут');
}
function clearRoute() { window.save('route', []); renderRoute(); }

async function renderRoute() {
  const route = load('route', []);
  const props = load('properties', []);
  const container = document.getElementById('routeStops');
  const distEl = document.getElementById('routeDist');

  if (!route.length) {
    container.innerHTML = '<span style="font-size:11px;color:var(--text3)">Нажмите на объект на карте, чтобы добавить в маршрут</span>';
    distEl.textContent = '';
    if (window.ymapRouteLine && window.ymapInst) {
      window.ymapInst.geoObjects.remove(window.ymapRouteLine);
      window.ymapRouteLine = null;
    }
    return;
  }

  let html = '';
  const points = [];
  route.forEach((id, i) => {
    const p = props.find(x => x.id === id);
    if (!p) return;
    html += `<div class="route-stop">
      <span class="route-stop-num">${i + 1}</span>
      ${p.street}, ${p.house}
      <span class="rm" onclick="removeFromRoute('${id}')">×</span>
    </div>`;
    if (p.lat && p.lng) {
      points.push([Number(p.lat), Number(p.lng)]);
    }
  });
  container.innerHTML = html;

  if (window.ymapRouteLine && window.ymapInst) {
    window.ymapInst.geoObjects.remove(window.ymapRouteLine);
    window.ymapRouteLine = null;
  }

  if (points.length >= 2 && window.ymapInst && window.ymapReady) {
    const mapContainer = document.getElementById('map');
    if (mapContainer) {
      mapContainer.style.display = 'none';
      mapContainer.offsetHeight;
      mapContainer.style.display = '';
      window.ymapInst.container.fitToViewport();
    }

    await new Promise(resolve => setTimeout(resolve, 50));

    const polyline = new window.ymaps.Polyline(points, {}, {
      strokeColor: '#FF0000',
      strokeWidth: 5,
      strokeOpacity: 0.9,
      zIndex: 1000
    });
    window.ymapInst.geoObjects.add(polyline);
    window.ymapRouteLine = polyline;

    const bounds = polyline.geometry.getBounds();
    if (bounds) {
      window.ymapInst.setBounds(bounds, {
        checkZoomRange: true,
        zoomMargin: 50
      }).then(() => {
        window.ymapInst.container.fitToViewport();
      });
    }

    let totalDistM = 0;
    for (let i = 1; i < points.length; i++) {
      const [lat1, lng1] = points[i - 1];
      const [lat2, lng2] = points[i];
      const R = 6371000;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng / 2) ** 2;
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      totalDistM += R * c;
    }
    const km = Math.round(totalDistM / 1000 * 10) / 10;
    const min = Math.round(km * 2.5);
    distEl.textContent = `≈ ${km} км · ~${min} мин`;
  } else if (points.length >= 2) {
    distEl.textContent = 'Карта ещё не готова';
  }
}

function removeFromRoute(id) {
  const route = window.load('route', []).filter(x => x !== id);
  window.save('route', route);
  renderRoute();
}
window.addToRoute = addToRoute;
window.clearRoute = clearRoute;
window.removeFromRoute = removeFromRoute;
window.renderRoute = renderRoute;