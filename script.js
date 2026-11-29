'use strict';
document.documentElement.classList.add('js');

// Each research card cycles its figures and captions independently.
document.querySelectorAll('.research-gallery').forEach(gallery => {
  const slides = [...gallery.querySelectorAll('[data-research-slide]')];
  const controls = gallery.closest('.research-highlight').querySelector('.research-gallery-controls');
  const count = controls.querySelector('[data-gallery-count]');
  let active = 0;
  function showFigure(index) {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== active; });
    count.textContent = `${active + 1}/${slides.length}`;
  }
  controls.querySelector('[data-gallery-prev]').addEventListener('click', () => showFigure(active - 1));
  controls.querySelector('[data-gallery-next]').addEventListener('click', () => showFigure(active + 1));
  controls.hidden = false;
});

// Enlarge research plots above the current page, with native modal keyboard support.
const figureLinks = [...document.querySelectorAll('.highlight-figure > a')];
if (figureLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const lightbox = document.createElement('dialog');
  lightbox.className = 'figure-lightbox';
  lightbox.setAttribute('aria-label', 'Enlarged research figure');
  lightbox.innerHTML = '<div class="figure-lightbox-toolbar"><button type="button" class="figure-lightbox-close" aria-label="Close enlarged figure">Close <span aria-hidden="true">×</span></button></div><img class="figure-lightbox-image" alt=""><p class="figure-lightbox-caption"></p>';
  document.body.append(lightbox);
  const enlargedImage = lightbox.querySelector('img');
  const caption = lightbox.querySelector('.figure-lightbox-caption');
  let figureTrigger = null;
  figureLinks.forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      figureTrigger = link;
      enlargedImage.src = link.href;
      enlargedImage.alt = link.querySelector('img').alt;
      caption.textContent = link.closest('figure').querySelector('figcaption')?.textContent.replace(/Click to enlarge\./g, '').trim() || '';
      lightbox.showModal();
      document.body.classList.add('figure-lightbox-open');
    });
  });
  lightbox.querySelector('button').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => {
    if (event.target !== lightbox) return;
    const rect = lightbox.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    document.body.classList.remove('figure-lightbox-open');
    figureTrigger?.focus();
  });
}

// Fade on the first visit in this tab and on reload, but not between pages.
let fadeBackground = true;
try {
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  fadeBackground = navigationType === 'reload'
    || sessionStorage.getItem('background-loaded') !== 'true';
} catch {
  // Keep the loading fade when session storage is unavailable.
}
if (!fadeBackground) {
  document.body.classList.add('background-ready', 'background-instant');
}

// Reveal the first background only after the photograph has loaded and decoded.
const backgroundImage = new Image();
backgroundImage.onload = async () => {
  try {
    await backgroundImage.decode();
  } catch {
    // A loaded image can still be displayed if decoding is unsupported or fails.
  }
  try {
    sessionStorage.setItem('background-loaded', 'true');
  } catch {
    // The background still works when session storage is unavailable.
  }
  if (!fadeBackground) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => document.body.classList.add('background-ready'));
  });
};
backgroundImage.src = 'assets/telescope-background.jpg';

const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
document.querySelector('#current-year').textContent = new Date().getFullYear();

// Preserve links to sections of the previous single-page website.
if (document.body.classList.contains('home-page')) {
  const previousSections = {
    '#about': 'bio.html', '#research': 'research.html',
    '#publications': 'publications.html', '#news': 'media.html', '#media': 'media.html',
    '#software': 'repositories.html', '#contact': 'contact.html'
  };
  if (previousSections[location.hash]) location.replace(previousSections[location.hash]);
}

// The shared script runs on every page; search is only present on Publications.
const search = document.querySelector('#publication-search');
if (search) {
  const year = document.querySelector('#publication-year');
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const publications = [...document.querySelectorAll('.publication')];
  const count = document.querySelector('#publication-count');
  const empty = document.querySelector('#no-results');
  let activeType = 'all';
  const normalize = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[−–—]/g, '-');
  const searchable = new Map(publications.map(item => [item, normalize(item.textContent + ' ' + item.dataset.keywords)]));
  function filterPublications() {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    publications.forEach(item => {
      const matches = (activeType === 'all' || item.dataset.type === activeType)
        && (year.value === 'all' || item.dataset.year === year.value)
        && terms.every(term => searchable.get(item).includes(term));
      item.hidden = !matches;
      if (matches) visible++;
    });
    count.textContent = `${visible} of ${publications.length} entries`;
    empty.hidden = visible !== 0;
  }
  document.querySelector('.publication-controls').hidden = false;
  document.querySelector('.filter-row').hidden = false;
  document.querySelector('.publication-controls').addEventListener('submit', event => event.preventDefault());
  search.addEventListener('input', filterPublications);
  year.addEventListener('change', filterPublications);
  filterButtons.forEach(button => button.addEventListener('click', () => {
    activeType = button.dataset.filter;
    filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    filterPublications();
  }));
  document.querySelector('#reset-filters').addEventListener('click', () => {
    search.value = '';
    year.value = 'all';
    activeType = 'all';
    filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.filter === 'all')));
    filterPublications();
    search.focus();
  });
  filterPublications();
}
