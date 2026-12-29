// Autoplay overrides preload="none", so enable it only as each demo approaches the viewport.
(() => {
  const videos = document.querySelectorAll('.rollout-video[data-autoplay]');
  const load = video => {
    video.autoplay = true;
    video.preload = 'auto';
  };
  if (!('IntersectionObserver' in window)) {
    videos.forEach(load);
    return;
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      load(target);
    }
  }, { rootMargin: '240px 0px' });
  videos.forEach(video => observer.observe(video));
})();
