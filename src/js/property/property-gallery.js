let lightboxPhotos = [];
let lightboxIdx = 0;

function openLightbox(startIdx) {
  if (!window._galleryPhotos || !window._galleryPhotos.length) return;
  lightboxPhotos = window._galleryPhotos;
  lightboxIdx = startIdx;
  showLightboxImage();
  document.getElementById('lightboxModal').classList.add('show');
  document.getElementById('lightboxPrev').onclick = () => {
    lightboxIdx = (lightboxIdx - 1 + lightboxPhotos.length) % lightboxPhotos.length;
    showLightboxImage();
  };
  document.getElementById('lightboxNext').onclick = () => {
    lightboxIdx = (lightboxIdx + 1) % lightboxPhotos.length;
    showLightboxImage();
  };
}

function showLightboxImage() {
  document.getElementById('lightboxImg').src = lightboxPhotos[lightboxIdx];
  document.getElementById('lightboxCounter').textContent = `${lightboxIdx + 1} / ${lightboxPhotos.length}`;
}

function closeLightbox() {
  document.getElementById('lightboxModal').classList.remove('show');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('lightboxModal').classList.contains('show')) closeLightbox();
});

window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
window.showLightboxImage = showLightboxImage;