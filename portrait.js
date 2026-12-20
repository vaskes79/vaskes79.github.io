// A short process film: portrait → signature terminal → VG mark → portrait.
(() => {
  const card = document.querySelector('.profile-portrait');
  if (!card) return;
  const photo = card.querySelector('img');
  const screen = card.querySelector('canvas');
  const toggle = card.querySelector('button');
  const ctx = screen.getContext('2d');
  if (!ctx) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  const editorBar = card.closest('.hero-visual').querySelector('.code-card-bar');
  function placeToggle() {
    (mobile.matches ? editorBar : card).append(toggle);
  }
  placeToggle();
  mobile.addEventListener('change', placeToggle);
  const { width: w, height: h } = screen;
  const mark = new Image();
  mark.src = 'images/favicon.svg';
  const scheme = matchMedia('(prefers-color-scheme: light)');
  const ease = t => t * t * (3 - 2 * t);

  Promise.all([photo.decode(), mark.decode()]).then(() => {
    // Keep logical coordinates stable while giving the glyph crisp edges on HiDPI screens.
    const density = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
    screen.width = w * density;
    screen.height = h * density;
    ctx.scale(density, density);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 116 * density;
    const ink = tile.getContext('2d');
    if (!ink) return;
    function drawMark(age, reveal) {
      const side = tile.width;
      const angle = 2 * Math.PI * ((age % 3400) / 3400);
      const dx = .48 * side * Math.cos(angle), dy = .48 * side * Math.sin(angle);
      const mid = side / 2;
      const gradient = ink.createLinearGradient(mid - dx, mid - dy, mid + dx, mid + dy);
      gradient.addColorStop(0, palette.accent);
      gradient.addColorStop(.5, palette.pink);
      gradient.addColorStop(1, palette.accent);
      ink.clearRect(0, 0, side, side);
      ink.drawImage(mark, 0, 0, side, side);
      ink.globalCompositeOperation = 'source-in';
      ink.fillStyle = gradient;
      ink.fillRect(0, 0, side, side);
      ink.globalCompositeOperation = 'source-over';
      const size = 104 + 12 * reveal;
      ctx.drawImage(tile, (w - size) / 2, (h - size) / 2 + 7 * (1 - reveal), size, size);
    }
    let palette;
    function readPalette() {
      const style = getComputedStyle(card);
      palette = Object.fromEntries(['bg', 'bg-elevated', 'accent', 'pink', 'text', 'muted'].map(key =>
        [key, style.getPropertyValue('--' + key).trim()]));
    }
    readPalette();

    function terminal(ms) {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = palette['bg-elevated'];
      ctx.fillRect(0, 0, w, 44);
      ctx.font = 'bold 19px monospace';
      ctx.fillStyle = palette.accent;
      ctx.fillText('VG / SIGNATURE', 14, 29);
      ctx.font = '20px monospace';
      const lines = [['whoami', 'Vasily Guzov'], ['sign --initials', 'VG']];
      lines.forEach(([cmd, reply], i) => {
        const age = ms - i * 1600;
        if (age < 0) return;
        const length = Math.floor(age / 60);
        const y = 92 + 80 * i;
        ctx.fillStyle = palette.text;
        ctx.fillText('> ' + cmd.slice(0, length) + (length <= cmd.length ? '▌' : ''), 14, y);
        if (age >= cmd.length * 60 + 180) {
          ctx.fillStyle = palette.muted;
          ctx.fillText(reply, 14, y + 28);
        }
      });
    }

    const photoEnd = 3200, markStart = photoEnd + 4300, fadeOut = markStart + 4100;
    const duration = fadeOut + 650;
    function paint(t) {
      screen.hidden = t < photoEnd;
      if (screen.hidden) return;
      screen.style.opacity = ease(Math.min(1, (t - photoEnd) / 550, (duration - t) / 650));
      if (t < markStart) {
        terminal(t - photoEnd);
        return;
      }
      const reveal = ease(Math.min(1, (t - markStart) / 700));
      if (reveal < 1) terminal(4300);
      ctx.globalAlpha = reveal;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);
      drawMark(t - markStart, reveal);
      ctx.globalAlpha = 1;
    }

    let elapsed = 0, last = null, raf = 0, paused = false, visible = false;
    function tick(now) {
      if (last !== null) elapsed = (elapsed + now - last) % duration;
      last = now;
      paint(elapsed);
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = null;
      toggle.hidden = motion.matches;
      if (motion.matches) {
        elapsed = 0;
        screen.hidden = true;
      } else if (visible && !paused && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    }
    scheme.addEventListener('change', () => {
      readPalette();
      if (!motion.matches) paint(elapsed);
    });
    toggle.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(card);
  }).catch(() => { /* Leave the original photograph in place if an asset fails. */ });
})();
