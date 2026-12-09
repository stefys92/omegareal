const levels = [1, 0.9, 0.8, 0.7, 0.6, 0.5];

export function createFrameBudget(onScale) {
  let seconds = 0, frames = 0, slow = 0, fast = 0, level = 0;
  return {
    update(delta, active) {
      if (!active) {
        seconds = frames = slow = fast = 0;
        return;
      }
      if (!Number.isFinite(delta) || delta <= 0) return;
      seconds += Math.min(delta, 0.25);
      frames++;
      if (seconds < 1) return;
      const average = seconds / frames;
      seconds = frames = 0;
      slow = average > 0.019 ? slow + 1 : 0;
      fast = average < 0.015 ? fast + 1 : 0;
      const next = average > 0.040 ? Math.min(level + 2, levels.length - 1) : slow >= 2 ? Math.min(level + 1, levels.length - 1) :
        fast >= 5 ? Math.max(level - 1, 0) : level;
      if (next === level) return;
      level = next;
      slow = fast = 0;
      onScale(levels[level]);
    },
  };
}

export function attachDevLan(renderer, { maxPixelRatio }) {
  const ceiling = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  const applyScale = (scale) => {
    renderer.setPixelRatio(ceiling * scale);
    renderer.domElement.dataset.devlanScale = String(scale);
  };
  applyScale(1);
  const budget = createFrameBudget(applyScale);
  const animationTracks = new Map();
  function addAnimation(name, callback) {
    if (animationTracks.has(name)) throw new Error('Duplicate DevLAN animation: '+name);
    animationTracks.set(name, callback);
    return () => animationTracks.delete(name);
  }
  function animate(names, time, delta) {
    const dt = Math.min(0.05, Math.max(0, Number.isFinite(delta) ? delta : 0));
    for (const name of names) {
      const callback = animationTracks.get(name);
      if (callback) callback(time, dt);
    }
  }
  return {
    addAnimation,
    animate,
    update(delta) {
      budget.update(delta, !document.hidden && !renderer.xr.isPresenting);
    },
  };
}
