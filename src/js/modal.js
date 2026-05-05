function openModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id) {
  document.getElementById(id).classList.remove('show');
  if (id === 'propModal') {
    document.getElementById('propId').value = '';
    document.getElementById('propModalTitle').textContent = 'Новый объект недвижимости';
  }
}
document.querySelectorAll('.modal-overlay').forEach(o => {
  o.addEventListener('click', function(e) {
    if (e.target === this) {
      this.classList.remove('show');
      if (this.id === 'propModal') {
        document.getElementById('propId').value = '';
        document.getElementById('propModalTitle').textContent = 'Новый объект недвижимости';
      }
    }
  });
});
window.openModal = openModal;
window.closeModal = closeModal;