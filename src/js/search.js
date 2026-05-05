function onSearch(q) {
  const res = document.getElementById('searchResults');
  if (!q || q.length < 2) { res.classList.remove('show'); return; }
  const props = load('properties', []);
  const found = props.filter(p =>
    (p.street + ' ' + p.house + ' ' + p.district + ' ' + p.city + ' ' + (p.desc || ''))
      .toLowerCase().includes(q.toLowerCase())
  ).slice(0, 8);
  if (!found.length) { res.classList.remove('show'); return; }
  res.innerHTML = found.map(p => `
    <div class="search-result-item" onclick="selectSearchResult('${p.id}')">
      <span class="sr-price">${fmtPrice(p.price)}</span>
      <div class="sr-addr">${p.street}, ${p.house}</div>
      <div class="sr-meta">${p.district}, ${p.city} · ${p.sq} м² · ${typeLabel(p.type)}</div>
    </div>`).join('');
  res.classList.add('show');
}

function selectSearchResult(id) {
  document.getElementById('searchResults').classList.remove('show');
  document.getElementById('globalSearch').value = '';
  openDetail(id);
}

document.addEventListener('click', e => {
  if (!e.target.closest('.topbar-search')) document.getElementById('searchResults').classList.remove('show');
});
window.onSearch = onSearch;
window.selectSearchResult = selectSearchResult;