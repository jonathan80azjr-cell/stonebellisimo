// Starts the BiteSites footer mark. The kit's files in this folder stay unedited; raise ?v= here and on the page when they change.
const logo = document.querySelector('.bitesites-morph-logo');
if (logo && 'IntersectionObserver' in window) {
  const watcher = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    watcher.disconnect();
    import('./bitesites-credit-footer.js?v=3').then(({ attach }) => attach(logo)).catch(() => {});
  }, { rootMargin: '2000px 0px' });
  watcher.observe(logo);
}
