  //@include pure/mutators.js
  // ---------- Daily Challenge mutator ----------
  // Today's rule twist (see src/pure/mutators.js for the list and the fairness rationale).
  // activeMutator is non-null only during a Daily Challenge run; everything else asks
  // mutatorMult()/mutatorLives(), which are no-ops (x1 / 3 lives) outside one, so call sites
  // don't need their own daily checks.
  let activeMutator = null;
  function todaysMutator() { return pickMutator(dailySeedNumber()); }
  function mutatorMult(what) { return activeMutator && activeMutator[what] ? activeMutator[what] : 1; }
  function mutatorLives() { return activeMutator ? activeMutator.lives : 3; }
  function refreshDailyMutatorNote() {
    const el = document.getElementById('dailyMutatorNote');
    if (!el) return;
    const m = todaysMutator();
    el.textContent = `Today's mutator: ${m.label} — ${m.desc}`;
    el.classList.remove('hidden');
  }
  refreshDailyMutatorNote();
