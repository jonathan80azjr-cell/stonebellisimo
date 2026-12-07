// Host glue for the vendored BiteSites credit footer (same mark as oasispurifiedwater.com).
// The vendored files in this folder stay unedited; site-specific options live here.
import { render } from './bitesites-credit-footer.js?v=1';

const logoSrc = new URL('./bitesites-logo-full.webp?v=1', import.meta.url).href;

document.querySelectorAll('[data-bitesites-credit]').forEach(mount => {
  render(mount, { onDark: true, logoSrc });
});
