  // ---------- Accessibility helpers: canvas text scaling + screen-reader announcements ----------
  // The menu/panel text-size setting (uiTextScale, see 120-settings.js) only ever scaled DOM
  // panels via CSS zoom — in-canvas labels (ammo counts, capsule glyphs, launch hint, R/G
  // paddle labels) stayed at their hardcoded 9-14px. These helpers scale canvas fonts by the
  // same factor the DOM panels use, so one setting now covers the play field too. Called only
  // at draw time (never during initial script execution), so reading uiTextScale here is safe
  // even though this file sorts before 120-settings.js.
  function canvasTextScale() {
    if (uiTextScale === 'large') return 1.15;
    if (uiTextScale === 'larger') return 1.3;
    return 1;
  }
  function scaledCanvasFont(sizePx, weight) {
    const px = Math.round(sizePx * canvasTextScale());
    return (weight === '' ? '' : (weight || 'bold') + ' ') + px + 'px Segoe UI, Arial';
  }

  // Screen-reader announcements for major in-game moments that are otherwise canvas-only or
  // silent (sector start/clear, game over). Life-lost already goes through showToast(), whose
  // container is aria-live, so it deliberately does NOT also announce here (no double-talk).
  // The element is created lazily and kept visually hidden; it must never be visible.
  let srAnnouncerEl = null;
  function announceSR(message) {
    if (!message) return;
    if (!srAnnouncerEl) {
      srAnnouncerEl = document.createElement('div');
      srAnnouncerEl.setAttribute('aria-live', 'polite');
      srAnnouncerEl.setAttribute('role', 'status');
      srAnnouncerEl.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
      document.body.appendChild(srAnnouncerEl);
    }
    srAnnouncerEl.textContent = '';
    setTimeout(() => { srAnnouncerEl.textContent = message; }, 40);
  }
