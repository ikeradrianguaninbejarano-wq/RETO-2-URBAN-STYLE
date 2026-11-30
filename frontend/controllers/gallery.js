export function initializeGallery({ zoom, show }) {
  document.addEventListener('click', event => {
    const thumb = event.target.closest('[data-gallery-image]');
    if (thumb) {
      const gallery = thumb.closest('[data-gallery]');
      const main = gallery.querySelector('.gallery-main');
      main.src = thumb.dataset.galleryImage;
      main.alt = thumb.dataset.galleryAlt;
      gallery.querySelectorAll('[data-gallery-image]').forEach(el => el.setAttribute('aria-pressed', String(el === thumb)));
    }
    const enlarge = event.target.closest('[data-zoom]');
    if (enlarge) {
      const main = enlarge.querySelector('img'), image = zoom.querySelector('img');
      image.src = main.src;
      image.alt = main.alt + ', imagen ampliada';
      show(zoom, enlarge);
    }
  });
}
