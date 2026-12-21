  // ---------- Toasts (pickup notifications + achievements) ----------
  function showToast(text, isAchievement, badge) {
    const el = document.createElement('div');
    el.className = 'toast' + (isAchievement ? ' achievement' : '');
    el.textContent = (isAchievement ? (badge || '🏆') + ' ' : '') + text;
    toastContainerEl.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, isAchievement ? 2600 : 1400);
  }

