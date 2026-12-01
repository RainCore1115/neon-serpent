// Keyboard + pointer input wiring.

const KEY_DIRS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

export function attachInput({ canvas, onDir, onStart, onRestart, onPause }) {
  function onKeyDown(e) {
    const code = e.code;

    if (KEY_DIRS[code]) {
      e.preventDefault();
      onDir(KEY_DIRS[code]);
      return;
    }

    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      e.preventDefault();
      onStart();
      return;
    }

    if (code === 'KeyR') {
      e.preventDefault();
      onRestart();
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      e.preventDefault();
      onPause();
    }
  }

  function onPointerDown(e) {
    e.preventDefault();
    canvas.focus();
    onStart();
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return function detach() {
    window.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('pointerdown', onPointerDown);
  };
}
