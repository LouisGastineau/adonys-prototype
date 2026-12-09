const defaults = { stature: 175, chest: 96, waist: 82, hips: 98, fit: 'regular', color: '#e9dfcc' };
const state = { ...defaults };
const form = document.querySelector('#fitting-controls');
const container = document.querySelector('#fitting-scene');
const status = document.querySelector('#controls-status');
const message = document.querySelector('#scene-message');
const sceneButtons = [...document.querySelectorAll('button[data-view], button[data-zoom]')];
let scene;
sceneButtons.forEach(button => { button.disabled = true; });

function render() {
  const fitNames = { slim: 'ajustée', regular: 'droite', oversize: 'oversize' };
  document.querySelector('#look-label').textContent = `T-shirt · Coupe ${fitNames[state.fit]}`;
  document.querySelector('#color-name').textContent = form.querySelector('[name="color"]:checked').dataset.name;
  container.setAttribute('aria-label', `Mannequin 3D de ${state.stature} cm, t-shirt coupe ${fitNames[state.fit]}, couleur ${document.querySelector('#color-name').textContent}`);
  scene?.update(state);
}

// Keep incomplete typing intact; commit and clamp a measurement on change.
for (const name of ['stature', 'chest', 'waist', 'hips']) {
  const number = form.elements[name];
  const range = form.querySelector(`[data-range="${name}"]`);
  const commit = () => {
    const entered = number.valueAsNumber;
    const value = Number.isFinite(entered)
      ? Math.min(Number(number.max), Math.max(Number(number.min), Math.round(entered)))
      : state[name];
    number.value = range.value = value;
    state[name] = value;
    if (entered !== value) status.textContent = `${number.labels[0].textContent} : valeur ajustée à ${value} cm.`;
    render();
  };
  number.addEventListener('change', commit);
  number.addEventListener('input', () => {
    const value = number.valueAsNumber;
    if (Number.isFinite(value) && value >= Number(number.min) && value <= Number(number.max)) {
      state[name] = value;
      range.value = value;
      render();
    }
  });
  range.addEventListener('input', () => {
    number.value = range.value;
    commit();
  });
}

form.addEventListener('change', event => {
  if (event.target.name === 'fit' || event.target.name === 'color') {
    state[event.target.name] = event.target.value;
    render();
  }
});
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', () => {
  Object.assign(state, defaults);
  // The browser restores input defaults after the reset event.
  requestAnimationFrame(() => {
    render();
    scene?.setView('reset');
    document.querySelectorAll('button[data-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === 'front'));
    });
    status.textContent = 'Les mesures, la coupe, la couleur et la vue ont été réinitialisées.';
  });
});
document.querySelectorAll('button[data-view]').forEach(button => {
  button.addEventListener('click', () => {
    scene?.setView(button.dataset.view);
    document.querySelectorAll('button[data-view]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  });
});
document.querySelectorAll('button[data-zoom]').forEach(button => {
  button.addEventListener('click', () => scene?.zoom(Number(button.dataset.zoom) * 0.25));
});
container.addEventListener('pointermove', event => {
  if (event.buttons) document.querySelectorAll('button[data-view]').forEach(button => button.setAttribute('aria-pressed', 'false'));
});

try {
  const { createFittingScene } = await import('./fitting-scene.js');
  scene = createFittingScene(container);
  render();
  message.hidden = true;
  container.dataset.ready = 'true';
  sceneButtons.forEach(button => { button.disabled = false; });
} catch (error) {
  message.textContent = 'L’aperçu 3D n’est pas disponible. Essayez un navigateur récent avec l’accélération graphique activée, puis rechargez cette page.';
  container.dataset.ready = 'false';
  console.warn('Impossible de démarrer la cabine 3D.', error);
}
window.addEventListener('pagehide', event => {
  if (!event.persisted) scene?.dispose();
});


