  // ---------- Toasts (pickup notifications + achievements) ----------
  function showToast(text, isAchievement, badge, duration) {
    const el = document.createElement('div');
    el.className = 'toast' + (isAchievement ? ' achievement' : '');
    if (isAchievement) {
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = (badge || '🏆') + ' ';
      el.appendChild(icon);
    }
    // Keep the message separate from its badge so the language layer can
    // translate the same text in a toast and in the collection screen.
    el.appendChild(document.createTextNode(text));
    toastContainerEl.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, duration ?? (isAchievement ? 2600 : 1400));
  }

