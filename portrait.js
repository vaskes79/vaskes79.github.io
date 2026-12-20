// A short process film: source → pixel studio → render → source.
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
  const pixel = new Image();
  pixel.src = 'images/portrait-pixel.png';
  const clamp = n => Math.max(0, Math.min(1, n));

  function layer() {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  }

  Promise.all([photo.decode(), pixel.decode()]).then(() => {
    const source = layer(), art = layer(), term = layer();
    if (!source || !art || !term) return;
    // Double the resolution at each step without moving the portrait's crop.
    const detail = [1, 2, 4].map(factor => {
      const buffer = document.createElement('canvas');
      buffer.width = pixel.naturalWidth * factor;
      buffer.height = pixel.naturalHeight * factor;
      return buffer;
    });
    function cropPhoto() {
      // Match the actual CSS content box (without its border or rotation).
      const style = getComputedStyle(photo);
      const cw = parseFloat(style.width), ch = parseFloat(style.height);
      if (!(cw > 0 && ch > 0)) return;
      const cover = Math.max(cw / photo.naturalWidth, ch / photo.naturalHeight);
      const sw = cw / cover, sh = ch / cover;
      source.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) * .28,
        sw, sh, 0, 0, w, h);
      for (const buffer of detail) {
        const sample = buffer.getContext('2d');
        sample.imageSmoothingQuality = 'high';
        sample.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) * .28,
          sw, sh, 0, 0, buffer.width, buffer.height);
      }
    }
    cropPhoto();
    new ResizeObserver(cropPhoto).observe(photo);
    art.imageSmoothingEnabled = false;
    art.drawImage(pixel, 0, 0, w, h);

    const commands = [
      ['load portrait', 'source ready'],
      ['pixelate 36x44', 'grid applied'],
      ['palette 24', 'render ready'],
    ];
    function terminal(ms) {
      term.fillStyle = '#191a23';
      term.fillRect(0, 0, w, h);
      term.fillStyle = '#30323f';
      term.fillRect(0, 0, w, 44);
      term.font = 'bold 19px monospace';
      term.fillStyle = '#bd93f9';
      term.fillText('▸ PIXEL STUDIO', 14, 29);
      term.font = '20px monospace';
      commands.forEach(([cmd, reply], i) => {
        const age = ms - i * 1750;
        if (age < 0) return;
        const y = 80 + i * 73;
        const length = Math.floor(age / 75);
        term.fillStyle = '#f8f8f2';
        term.fillText('> ' + cmd.slice(0, length) + (length <= cmd.length ? '▌' : ''), 12, y);
        if (age >= cmd.length * 75 + 210) {
          term.fillStyle = '#72ecc1';
          term.fillText(reply, 12, y + 27);
        }
      });
      return term.canvas;
    }

    const termFirst = layer(), termLast = layer();
    termFirst.drawImage(terminal(0), 0, 0);
    termLast.drawImage(terminal(5600), 0, 0);

    const ease = t => t * t * (3 - 2 * t);
    const grains = [];
    const cols = pixel.naturalWidth, rows = pixel.naturalHeight;
    const cracks = Array.from({ length: 5 }, () => [Math.random() * w, Math.random() * h]);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = Math.round(col * w / cols), y = Math.round(row * h / rows);
        const distance = Math.min(...cracks.map(([cx, cy]) => Math.hypot(x - cx, y - cy)));
        grains.push({ x, y, gw: Math.round((col + 1) * w / cols) - x,
          gh: Math.round((row + 1) * h / rows) - y,
          release: Math.min(.55, distance / h) + .07 * Math.random(),
          pour: .38 * (1 - row / rows) + .08 * Math.sin(col * .45) ** 2 + .10 * Math.random(),
          drift: (Math.random() - .5) * 48, hop: 7 + Math.random() * 18,
        });
      }
    }

    function crumble(t) {
      ctx.drawImage(termFirst.canvas, 0, 0);
      for (const { x, y, gw, gh, release, drift, hop } of grains) {
        const p = clamp((t - release) / .38);
        const py = Math.round(y + (h - y + gh) * p * p - hop * Math.sin(Math.PI * p));
        if (py >= h) continue;
        const side = 1 - .45 * p;
        ctx.drawImage(source.canvas, x, y, gw, gh, Math.round(x + drift * p), py,
          Math.round(gw * side), Math.round(gh * side));
      }
    }

    function pour(t) {
      ctx.drawImage(termLast.canvas, 0, 0);
      for (const { x, y, gw, gh, pour: start, drift, hop } of grains) {
        const p = clamp((t - start) / .40);
        if (!p) continue;
        const fall = Math.min(1, p / .84), bounce = clamp((p - .84) / .16);
        const py = -gh + (y + gh) * fall * fall - hop * .16 * 4 * bounce * (1 - bounce);
        ctx.drawImage(art.canvas, x, y, gw, gh, Math.round(x + drift * (1 - fall)), Math.round(py), gw, gh);
      }
    }

    const levels = [art.canvas, ...detail];
    function refine(t) {
      // Overlap resolutions instead of stopping and restarting at each level.
      // The live <img> is the final level, visible through the cleared canvas.
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      for (let i = levels.length - 1; i >= 0; i--) {
        ctx.globalAlpha = 1 - ease(clamp((t - .14 * i) / .58));
        if (ctx.globalAlpha > 0) ctx.drawImage(levels[i], 0, 0, w, h);
      }
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = true;
    }

    const shift = 1800, photoEnd = 3200, termStart = photoEnd + shift;
    const termEnd = termStart + 5600, artStart = termEnd + shift;
    const artEnd = artStart + 3400, duration = artEnd + shift;
    const handoff = 260;
    function paint(t) {
      // Keep the same compositing layer across the loop, even on a rotated HiDPI card.
      // A transparent canvas shows the original photo without changing the layer tree.
      if (t < photoEnd) {
        if (!screen.hidden) ctx.clearRect(0, 0, w, h);
        return;
      }
      screen.hidden = false;
      screen.style.opacity = t < termStart ? ease(clamp((t - photoEnd) / handoff)) : 1;
      if (t < termStart) crumble((t - photoEnd) / shift);
      else if (t < termEnd) ctx.drawImage(terminal(t - termStart), 0, 0);
      else if (t < artStart) pour((t - termEnd) / shift);
      else if (t < artEnd) ctx.drawImage(art.canvas, 0, 0);
      else refine((t - artEnd) / shift);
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
