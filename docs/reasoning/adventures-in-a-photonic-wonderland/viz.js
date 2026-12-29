// Interactive figures for the photonics notebook post.
// Each <figure class="viz" data-viz="name"> in the post gets a canvas and its controls.
// Maths in figures is typeset by KaTeX in an HTML layer over the canvas, like the text.
// Animations only run while a figure is on screen, and start paused for reduced motion.
// The shared helpers are exposed as window.PhotonicsViz for em-wave-3d.js.
(function () {
  const INK = '#111';
  const MUTED = 'rgba(17, 17, 17, 0.6)';
  const FAINT = 'rgba(17, 17, 17, 0.14)';
  const E_COLOR = '#d1453b';
  const B_COLOR = '#2e6fd8';
  const GLASS = 'rgba(46, 111, 216, 0.13)';
  const FONT = '12px "Roboto Mono", ui-monospace, monospace';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------------------
  // Shared helpers
  // ---------------------------------------------------------------------------

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  // Text with maths between $...$, e.g. 'field at $z_0$'. The maths is rendered by KaTeX.
  function renderRich(content) {
    return content.split('$').map((part, i) => {
      if (i % 2 === 0) return escapeHtml(part);
      return window.katex ? window.katex.renderToString(part, { throwOnError: false }) : escapeHtml(part);
    }).join('');
  }

  // Row of controls, placed between the figure and its caption
  function makeControls(figure) {
    const bar = el('div', 'viz-controls');
    figure.insertBefore(bar, figure.querySelector('figcaption'));
    return bar;
  }

  function segmented(bar, options, initial, onChange) {
    const group = el('div', 'viz-segmented');
    options.forEach(([value, label]) => {
      const button = el('button', 'viz-button');
      button.innerHTML = renderRich(label);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(value === initial));
      button.addEventListener('click', () => {
        group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        onChange(value);
      });
      group.appendChild(button);
    });
    bar.appendChild(group);
    return group;
  }

  function slider(bar, label, { min, max, step, value, format }, onInput) {
    const wrap = el('label', 'viz-slider');
    const text = el('span', 'viz-slider-label');
    const input = el('input');
    // Let the range shrink beside its readout on very narrow screens.
    wrap.style.maxWidth = '100%';
    input.style.minWidth = '0';
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = value;
    const show = () => { text.innerHTML = renderRich(`${label} ${format(+input.value)}`); };
    input.addEventListener('input', () => { show(); onInput(+input.value); });
    show();
    // The readout sits after the slider, so its changing width can't shift the slider mid-drag
    wrap.append(input, text);
    bar.appendChild(wrap);
    return input;
  }

  function legend(bar, items) {
    const wrap = el('div', 'viz-legend');
    items.forEach(([color, label]) => {
      const item = el('span', 'viz-legend-item');
      const swatch = el('span', 'viz-swatch');
      swatch.style.background = color;
      const words = el('span');
      words.innerHTML = renderRich(label);
      item.append(swatch, words);
      wrap.appendChild(item);
    });
    bar.appendChild(wrap);
  }

  // A canvas that fills the stage's width. draw() runs after every resize. The first sizing
  // waits for a microtask, so the figure's setup (and its variables) has finished by then.
  function makeCanvas(figure, { aspect, minHeight, maxHeight = 520 }, draw) {
    const stage = figure.querySelector('.viz-stage');
    const canvas = el('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', figure.dataset.label || '');
    stage.appendChild(canvas);
    const view = { canvas, ctx: canvas.getContext('2d'), w: 0, h: 0 };
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      view.w = stage.clientWidth;
      view.h = Math.round(Math.min(maxHeight, Math.max(minHeight, view.w * aspect)));
      canvas.width = Math.round(view.w * dpr);
      canvas.height = Math.round(view.h * dpr);
      canvas.style.height = `${view.h}px`;
      view.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    new ResizeObserver(resize).observe(stage);
    queueMicrotask(resize);
    return view;
  }

  // HTML labels over the canvas. Each frame: begin(), label(...) for every label, end().
  // A label's KaTeX is only re-rendered when its content changes.
  function makeOverlay(figure) {
    const layer = el('div', 'viz-labels');
    figure.querySelector('.viz-stage').appendChild(layer);
    const labels = new Map();
    let used = new Set();
    return {
      begin() { used = new Set(); },
      label(key, content, x, y, { align = 'left', valign = 'middle', color = MUTED, backed = false } = {}) {
        let item = labels.get(key);
        if (!item) {
          item = { node: el('span', 'viz-label'), content: null };
          layer.appendChild(item.node);
          labels.set(key, item);
        }
        if (item.content !== content) {
          item.node.innerHTML = renderRich(content);
          item.content = content;
        }
        const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';
        const ty = valign === 'top' ? '0' : valign === 'bottom' ? '-100%' : '-50%';
        item.node.style.transform = `translate(${x}px, ${y}px) translate(${tx}, ${ty})`;
        item.node.style.color = color;
        item.node.classList.toggle('is-backed', backed);
        item.node.hidden = false;
        used.add(key);
        return item.node;
      },
      end() {
        labels.forEach((item, key) => { if (!used.has(key)) item.node.hidden = true; });
      },
    };
  }

  // Runs draw(t) every frame while the figure is visible and playing, with a play/pause button
  function animate(figure, bar, draw) {
    let playing = !reducedMotion;
    let visible = false;
    let last = null;
    let frame = null;
    const state = { t: 0 };

    const button = el('button', 'viz-button viz-play');
    button.type = 'button';
    const label = () => { button.textContent = playing ? 'pause' : 'play'; };
    label();
    bar.prepend(button);

    function loop(now) {
      frame = null;
      if (!playing || !visible) { last = null; return; }
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;
      state.t += dt;
      draw(state.t);
      frame = requestAnimationFrame(loop);
    }
    function kick() {
      if (frame === null && playing && visible) frame = requestAnimationFrame(loop);
    }
    button.addEventListener('click', () => { playing = !playing; label(); kick(); });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; kick(); }).observe(figure);

    state.redraw = () => draw(state.t);
    return state;
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function dot(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function arrowHead(ctx, x, y, angle, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - size * Math.cos(angle - 0.4), y - size * Math.sin(angle - 0.4));
    ctx.lineTo(x - size * Math.cos(angle + 0.4), y - size * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();
  }

  function text(ctx, value, x, y, { color = MUTED, align = 'left', baseline = 'alphabetic' } = {}) {
    ctx.font = FONT;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(value, x, y);
  }

  // Draws y = f(x) for x from x0 to x1 (canvas pixels)
  function plot(ctx, x0, x1, f, step = 2) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) {
      const y = f(x);
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const sinc = u => (Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));

  // ---------------------------------------------------------------------------
  // A charge moved once, or wiggled, and the disturbance it sends out
  // ---------------------------------------------------------------------------

  function chargeDisturbance(figure) {
    const bar = makeControls(figure);
    let motion = 'kick';
    const anim = animate(figure, bar, t => draw(t));
    segmented(bar, [['kick', 'one sharp jerk'], ['wiggle', 'keep wiggling']], motion,
      value => { motion = value; anim.t = 0; anim.redraw(); });
    const view = makeCanvas(figure, { aspect: 0.36, minHeight: 220, maxHeight: 320 }, () => draw(anim.t));
    const overlay = makeOverlay(figure);

    // Height of the charge over time: one quick bump every few seconds, or a steady sine
    const period = 4.5;
    const position = time => {
      if (motion === 'wiggle') return Math.sin(2 * Math.PI * time / 1.3);
      const tau = ((time % period) + period) % period;
      return Math.exp(-(((tau - 0.5) / 0.09) ** 2));
    };

    function draw(animTime) {
      // start part-way through, so a paused first frame already shows the pulse in flight
      const t = animTime + 1.6;
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const x0 = 46;
      const right = w - 14;
      const mid = h * 0.52;
      const amp = h * 0.3;
      const c = (right - x0) / 3.2;   // px per second

      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      line(ctx, x0, mid, right, mid);
      arrowHead(ctx, right, mid, 0, 7, FAINT);

      // field along the line: whatever the charge did, delayed by the travel time z / c
      ctx.strokeStyle = E_COLOR;
      ctx.lineWidth = 2;
      plot(ctx, x0 + 18, right, x => mid - amp * position(t - (x - x0) / c));

      // the charge, on the full range it can move along
      ctx.strokeStyle = MUTED;
      ctx.setLineDash([2, 4]);
      line(ctx, x0, mid - amp - 12, x0, mid + amp + 12);
      ctx.setLineDash([]);
      dot(ctx, x0, mid - amp * position(t), 9, INK);
      text(ctx, '+', x0, mid - amp * position(t) + 0.5, { color: '#fff', align: 'center', baseline: 'middle' });
      overlay.label('charge', 'charge', x0, h - 12, { align: 'center' });
      overlay.label('speed', 'disturbance travels outward at $c$ →', right, 16, { align: 'right' });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // A travelling wave, viewed four ways
  // ---------------------------------------------------------------------------

  function waveAnatomy(figure) {
    const bar = makeControls(figure);
    let mode = 'both';
    let pulseShape = false;
    let view;

    const anim = animate(figure, bar, t => draw(t));
    segmented(bar, [
      ['t', '$t$ fixed'],
      ['z', '$z$ fixed'],
      ['both', 'both vary'],
      ['phase', 'phase fixed'],
    ], mode, value => { mode = value; anim.t = 0; anim.redraw(); });
    segmented(bar, [['endless', 'endless wave'], ['pulse', 'short pulse']], 'endless',
      value => { pulseShape = value === 'pulse'; anim.t = 0; anim.redraw(); });

    view = makeCanvas(figure, { aspect: 0.5, minHeight: 280 }, () => draw(anim.t));
    const overlay = makeOverlay(figure);

    function draw(t) {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();

      const left = 28;
      const right = w - 16;
      const plotW = right - left;
      const lambda = plotW / 4.25;
      const k = (2 * Math.PI) / lambda;
      const speed = lambda * 0.32;            // px per second
      const omega = k * speed;

      // A short pulse: the same wave under a smooth on/off window that travels with it. Its
      // centre starts on a crest and wraps around after a whole number of wavelengths.
      const pulseLength = 2.5 * lambda;
      const edge = 0.3 * lambda;
      const start = Math.round(plotW / 2 / lambda) * lambda;
      const wrap = Math.ceil((plotW + 2 * pulseLength) / lambda) * lambda;
      const centre = time => ((start + speed * time + pulseLength) % wrap) - pulseLength;
      const onOff = (z, time) => 0.5 * (1 - Math.tanh((Math.abs(z - centre(time)) - pulseLength / 2) / edge));
      const E = (z, time) => Math.cos(k * z - omega * time) * (pulseShape ? onOff(z, time) : 1);

      const axis = (mid, label) => {
        ctx.strokeStyle = FAINT;
        ctx.lineWidth = 1;
        line(ctx, left, mid, right, mid);
        arrowHead(ctx, right, mid, 0, 7, FAINT);
        overlay.label(`axis-${label}`, `$${label}$`, right - 2, mid + 14, { align: 'right' });
      };

      if (mode === 'z') {
        // Two panels: the wave in space with a probe at z0 (top), and the field at z0 over time (bottom)
        const midS = h * 0.3;
        const midT = h * 0.76;
        const amp = h * 0.15;
        const z0 = plotW * 0.3;
        axis(midS, 'z');
        ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
        ctx.lineWidth = 1.5;
        plot(ctx, left, right, x => midS - amp * E(x - left, t));
        ctx.strokeStyle = MUTED;
        ctx.setLineDash([3, 4]);
        line(ctx, left + z0, midS - amp - 10, left + z0, midS + amp + 10);
        ctx.setLineDash([]);
        dot(ctx, left + z0, midS - amp * E(z0, t), 5, E_COLOR);
        overlay.label('z0', '$z_0$', left + z0 + 6, midS + amp + 12);
        overlay.label('top', 'the wave in space, with one spot $z_0$ marked', left, 14);

        axis(midT, 't');
        const seconds = 2.4 * (2 * Math.PI / omega);
        ctx.strokeStyle = E_COLOR;
        ctx.lineWidth = 2;
        plot(ctx, left, right - 8, x => midT - amp * E(z0, t - ((right - 8 - x) / (right - 8 - left)) * seconds));
        dot(ctx, right - 8, midT - amp * E(z0, t), 4, E_COLOR);
        overlay.label('bottom', 'the field at $z_0$ over time (newest on the right)', left, midT - amp - 16);
      } else {
        const mid = h * 0.52;
        const amp = h * 0.28;
        const y = value => mid - amp * value;
        axis(mid, 'z');
        const snapshotTime = mode === 't' ? 0 : t;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        plot(ctx, left, right, x => y(E(x - left, snapshotTime)));

        if (mode === 't') {
          // Time frozen: a snapshot. A cursor walks along z and the phase changes under it.
          const z = ((t * 0.18) % 1) * plotW;
          ctx.strokeStyle = FAINT;
          ctx.setLineDash([3, 4]);
          line(ctx, left + z, mid - amp - 10, left + z, mid + amp + 10);
          ctx.setLineDash([]);
          dot(ctx, left + z, y(E(z, 0)), 5, E_COLOR);
          overlay.label('readout', `$\\phi = kz - \\omega t = ${(k * z / Math.PI).toFixed(2)}\\,\\pi$`, left + 4, 18, { color: E_COLOR });
          overlay.label('note', '$t$ fixed: the phase changes as you move along $z$', left + 4, h - 14);
          if (!pulseShape) {
            const x1 = left + lambda;
            const x2 = left + 2 * lambda;
            const yb = mid - amp - 14;
            ctx.strokeStyle = MUTED;
            line(ctx, x1, yb, x2, yb);
            line(ctx, x1, yb - 4, x1, yb + 4);
            line(ctx, x2, yb - 4, x2, yb + 4);
            overlay.label('lambda', '$\\lambda$', (x1 + x2) / 2, yb - 12, { align: 'center', color: INK });
          }
        } else if (mode === 'both') {
          overlay.label('readout', '$\\vec{E}(z,t) = E_0 \\cos(kz - \\omega t)\\,\\hat{x}$', left + 4, 18, { color: INK });
          overlay.label('note', 'both vary: the wave travels at $v_p = \\omega / k$', left + 4, h - 14);
        } else {
          // Ride one crest: hold kz − ωt constant and the point moves at ω/k
          const span = Math.floor(plotW / lambda) * lambda;
          const z = pulseShape ? centre(t) : (speed * t) % span;
          if (!pulseShape) {
            ctx.strokeStyle = 'rgba(209, 69, 59, 0.45)';
            ctx.setLineDash([2, 4]);
            line(ctx, left, mid - amp - 8, left + z, mid - amp - 8);
            ctx.setLineDash([]);
          }
          if (z >= 0 && z <= plotW) dot(ctx, left + z, y(1), 6, E_COLOR);
          overlay.label('readout', '$kz - \\omega t = 0 \\;\\Rightarrow\\; z = \\dfrac{\\omega}{k}\\, t$', left + 4, 22, { color: E_COLOR });
          overlay.label('note', 'phase fixed: the red dot rides one crest at $v_p = \\omega / k$', left + 4, h - 14);
        }
      }
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // Crests matching along the boundary (Snell's law from the wave picture)
  // ---------------------------------------------------------------------------

  function snellWavefronts(figure) {
    const presets = {
      airGlass: { n1: 1, n2: 1.5, name1: 'air', name2: 'glass' },
      airSilicon: { n1: 1, n2: 3.48, name1: 'air', name2: 'silicon' },
    };
    let media = presets.airGlass;
    let theta1 = 40 * Math.PI / 180;
    const bar = makeControls(figure);
    const anim = animate(figure, bar, t => draw(t));
    segmented(bar, [['airGlass', 'air → glass'], ['airSilicon', 'air → silicon']], 'airGlass',
      value => { media = presets[value]; anim.redraw(); });
    slider(bar, 'angle', { min: 20, max: 75, step: 1, value: 40, format: v => `$\\theta_1 = ${v}^\\circ$` },
      v => { theta1 = v * Math.PI / 180; anim.redraw(); });
    legend(bar, [
      [E_COLOR, 'wave crests'],
      ['rgba(46, 111, 216, 0.45)', 'glass (or silicon)'],
      [INK, 'where crests meet the surface'],
    ]);
    const view = makeCanvas(figure, { aspect: 0.6, minHeight: 300 }, () => draw(anim.t));
    const overlay = makeOverlay(figure);

    function draw(t) {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const { n1, n2, name1, name2 } = media;
      const cx = w / 2;
      const cy = h / 2;
      const lambda1 = Math.max(26, Math.min(44, w / 16));
      const lambda2 = lambda1 * n1 / n2;
      const theta2 = Math.asin((n1 / n2) * Math.sin(theta1));
      const shift = (t * 0.5) % 1;       // every wave has the same frequency, so the crests advance together
      const diag = Math.hypot(w, h);

      const R = Math.min(w, h) * 0.3;
      const dIn = [Math.sin(theta1), Math.cos(theta1)];
      const dRef = [Math.sin(theta1), -Math.cos(theta1)];
      const dOut = [Math.sin(theta2), Math.cos(theta2)];
      const airFill = 'rgba(255, 255, 255, 0.55)';
      const glassFill = n2 > 2 ? 'rgba(46, 111, 216, 0.22)' : GLASS;

      // Labels first, so the crest lines can leave a gap behind each one (no white boxes)
      const deg = r => (r * 180 / Math.PI).toFixed(1);
      const nodes = [
        overlay.label('k1', '$\\vec{k}_1$', cx - R * dIn[0] - 8, cy - R * dIn[1], { align: 'right', color: INK }),
        overlay.label('kr', '$\\vec{k}_r$', cx + R * 0.8 * dRef[0] + 8, cy + R * 0.8 * dRef[1], { color: INK }),
        overlay.label('k2', '$\\vec{k}_2$', cx + R * dOut[0] + 8, cy + R * dOut[1], { color: INK }),
        overlay.label('n1', `${name1}, $n_1 = ${n1.toFixed(2)}$`, 12, 18, { color: INK }),
        overlay.label('n2', `${name2}, $n_2 = ${n2.toFixed(2)}$`, 12, h - 16, { color: INK }),
        overlay.label('angles', `$\\theta_1 = ${deg(theta1)}^\\circ \\quad \\theta_2 = ${deg(theta2)}^\\circ$`, w - 12, 18, { align: 'right', color: INK }),
      ];
      const origin = view.canvas.getBoundingClientRect();
      const gaps = nodes.map(node => {
        const r = node.getBoundingClientRect();
        return [r.left - origin.left - 4, r.top - origin.top - 2, r.width + 8, r.height + 4];
      });

      // air above, glass below
      ctx.fillStyle = airFill;
      ctx.fillRect(0, 0, w, cy);
      ctx.fillStyle = glassFill;
      ctx.fillRect(0, cy, w, h - cy);

      // crest lines of a wave travelling along unit vector d with wavelength lam, clipped to one half
      const crests = (d, lam, top, style, width, dash) => {
        ctx.save();
        ctx.beginPath();
        if (top) ctx.rect(0, 0, w, cy); else ctx.rect(0, cy, w, h - cy);
        ctx.clip();
        ctx.strokeStyle = style;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        const along = [-d[1], d[0]];
        const count = Math.ceil(diag / lam) + 1;
        for (let m = -count; m <= count; m++) {
          const s = (m + shift) * lam;
          const px = cx + d[0] * s;
          const py = cy + d[1] * s;
          line(ctx, px - along[0] * diag, py - along[1] * diag, px + along[0] * diag, py + along[1] * diag);
        }
        ctx.restore();
      };
      crests(dRef, lambda1, true, 'rgba(209, 69, 59, 0.3)', 1.2, [4, 4]);
      crests(dIn, lambda1, true, 'rgba(209, 69, 59, 0.85)', 1.6, []);
      crests(dOut, lambda2, false, 'rgba(209, 69, 59, 0.85)', 1.6, []);

      // clear the crests behind each label, refilled with that region's own colour
      gaps.forEach(([x, y, gw, gh]) => {
        ctx.clearRect(x, y, gw, gh);
        ctx.fillStyle = y + gh / 2 < cy ? airFill : glassFill;
        ctx.fillRect(x, y, gw, gh);
      });

      // the surface, and where the crests meet it: the same points for all three waves
      const spacing = lambda1 / Math.sin(theta1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      line(ctx, 0, cy, w, cy);
      for (let m = -Math.ceil(w / spacing) - 1; m <= Math.ceil(w / spacing) + 1; m++) {
        const x = cx + (m + shift) * spacing;
        if (x > 0 && x < w) dot(ctx, x, cy, 3.2, INK);
      }

      // wave vectors
      const vec = (x1, y1, x2, y2) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        line(ctx, x1, y1, x2, y2);
        arrowHead(ctx, x2, y2, Math.atan2(y2 - y1, x2 - x1), 8, INK);
      };
      vec(cx - R * dIn[0], cy - R * dIn[1], cx - 6 * dIn[0], cy - 6 * dIn[1]);
      vec(cx + 6 * dRef[0], cy + 6 * dRef[1], cx + R * 0.8 * dRef[0], cy + R * 0.8 * dRef[1]);
      vec(cx + 6 * dOut[0], cy + 6 * dOut[1], cx + R * dOut[0], cy + R * dOut[1]);
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // Snell's law and total internal reflection
  // ---------------------------------------------------------------------------

  function snell(figure) {
    const presets = {
      airGlass: { n1: 1.0003, n2: 1.5, name1: 'air', name2: 'glass' },
      glassAir: { n1: 1.5, n2: 1.0003, name1: 'glass', name2: 'air' },
      siSilica: { n1: 3.48, n2: 1.44, name1: 'silicon', name2: 'silica' },
    };
    let media = presets.airGlass;
    let theta1 = 35 * Math.PI / 180;
    const bar = makeControls(figure);
    segmented(bar, [
      ['airGlass', 'air → glass'],
      ['glassAir', 'glass → air'],
      ['siSilica', 'silicon → silica'],
    ], 'airGlass', value => { media = presets[value]; draw(); });
    slider(bar, 'angle', { min: 0, max: 89, step: 0.5, value: 35, format: v => `$\\theta_1 = ${v.toFixed(1)}^\\circ$` },
      v => { theta1 = v * Math.PI / 180; draw(); });

    const view = makeCanvas(figure, { aspect: 0.6, minHeight: 300 }, () => draw());
    const overlay = makeOverlay(figure);

    function tint(n) {
      return `rgba(46, 111, 216, ${Math.min(0.2, (n - 1) * 0.08)})`;
    }

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const { n1, n2, name1, name2 } = media;
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w * 0.42, h * 0.46);

      ctx.fillStyle = tint(n1);
      ctx.fillRect(0, 0, w, cy);
      ctx.fillStyle = tint(n2);
      ctx.fillRect(0, cy, w, h - cy);
      overlay.label('m1', `${name1}, $n_1 = ${n1.toFixed(2)}$`, 12, 18, { color: INK });
      overlay.label('m2', `${name2}, $n_2 = ${n2.toFixed(2)}$`, 12, h - 16, { color: INK });

      // normal
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      line(ctx, cx, cy - R, cx, cy + R);
      ctx.setLineDash([]);

      const s1 = Math.sin(theta1);
      const c1 = Math.cos(theta1);
      const sin2 = (n1 / n2) * s1;
      const tir = sin2 > 1;
      let reflectance = 1;
      let theta2 = null;
      if (!tir) {
        theta2 = Math.asin(sin2);
        const c2 = Math.cos(theta2);
        const rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2);
        const rp = (n2 * c1 - n1 * c2) / (n2 * c1 + n1 * c2);
        reflectance = (rs * rs + rp * rp) / 2;
      }

      const ray = (x1, y1, x2, y2, alpha, width) => {
        const color = `rgba(209, 69, 59, ${alpha})`;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        line(ctx, x1, y1, x2, y2);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        arrowHead(ctx, x1 + (x2 - x1) * 0.6, y1 + (y2 - y1) * 0.6, angle, 9, color);
      };

      // incident, reflected, transmitted
      ray(cx - R * s1, cy - R * c1, cx, cy, 1, 2.5);
      ray(cx, cy, cx + R * s1, cy - R * c1, Math.max(0.12, reflectance), 1 + 2 * reflectance);
      if (!tir) {
        const transmittance = 1 - reflectance;
        ray(cx, cy, cx + R * Math.sin(theta2), cy + R * Math.cos(theta2), Math.max(0.12, transmittance), 1 + 2 * transmittance);
      }

      // angle arcs
      const arcR = Math.min(46, R * 0.3);
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, -Math.PI / 2 - theta1, -Math.PI / 2);
      ctx.stroke();
      overlay.label('a1', '$\\theta_1$', cx - arcR * Math.sin(theta1 / 2) - 4, cy - arcR - 10, { align: 'right', color: INK });
      if (!tir) {
        ctx.beginPath();
        ctx.arc(cx, cy, arcR, Math.PI / 2 - theta2, Math.PI / 2);
        ctx.stroke();
        overlay.label('a2', '$\\theta_2$', cx + arcR * Math.sin(theta2 / 2) + 4, cy + arcR + 10, { color: INK });
      }

      const deg = r => (r * 180 / Math.PI).toFixed(1);
      const lines = [`$\\theta_1 = ${deg(theta1)}^\\circ$`, tir ? '$\\theta_2$: none' : `$\\theta_2 = ${deg(theta2)}^\\circ$`];
      if (n1 > n2) lines.push(`$\\theta_c = ${deg(Math.asin(n2 / n1))}^\\circ$`);
      lines.push(`reflected ${(reflectance * 100).toFixed(0)}%`);
      lines.forEach((value, i) => overlay.label(`r${i}`, value, w - 12, 18 + i * 20, { align: 'right', color: i < 2 ? INK : MUTED }));
      if (tir) overlay.label('tir', 'total internal reflection', w - 12, h - 16, { align: 'right', color: E_COLOR });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // White light and a laser through a glass prism
  // ---------------------------------------------------------------------------

  // Refractive index of ordinary optical glass (BK7, Sellmeier equation; wavelength in micrometres)
  function nGlass(lambdaUm) {
    const l2 = lambdaUm * lambdaUm;
    return Math.sqrt(1
      + (1.03961212 * l2) / (l2 - 0.00600069867)
      + (0.231792344 * l2) / (l2 - 0.0200179144)
      + (1.01046945 * l2) / (l2 - 103.560653));
  }

  // Approximate visible colour of a wavelength in nm
  function wavelengthColor(nm, alpha = 1) {
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
    else { r = 1; }
    let fade = 1;
    if (nm < 420) fade = 0.3 + 0.7 * (nm - 380) / 40;
    else if (nm > 680) fade = 0.3 + 0.7 * (720 - nm) / 40;
    const c = v => Math.round(255 * Math.pow(v * fade, 0.8) * 0.9);
    return `rgba(${c(r)}, ${c(g)}, ${c(b)}, ${alpha})`;
  }

  // Refract unit direction d through a surface with normal nrm (either side); null on total internal reflection
  function refract(d, nrm, eta) {
    let nx = nrm[0], ny = nrm[1];
    let cosi = -(d[0] * nx + d[1] * ny);
    if (cosi < 0) { nx = -nx; ny = -ny; cosi = -cosi; }
    const sin2t = eta * eta * (1 - cosi * cosi);
    if (sin2t > 1) return null;
    const k = eta * cosi - Math.sqrt(1 - sin2t);
    return [eta * d[0] + k * nx, eta * d[1] + k * ny];
  }

  // Distance along ray p + s d to segment a-b, or null
  function hitSegment(p, d, a, b) {
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const denom = d[0] * ey - d[1] * ex;
    if (Math.abs(denom) < 1e-9) return null;
    const s = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / denom;
    const u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / denom;
    return s > 1e-6 && u >= 0 && u <= 1 ? s : null;
  }

  function prism(figure) {
    let source = 'white';
    let exaggerate = 5;
    let incidence = 49 * Math.PI / 180;
    const bar = makeControls(figure);
    segmented(bar, [['white', 'white light'], ['laser', 'red laser']], source, value => { source = value; draw(); });
    slider(bar, 'dispersion', { min: 1, max: 20, step: 1, value: exaggerate, format: v => `×${v}${v === 1 ? ' (real)' : ''}` },
      v => { exaggerate = v; draw(); });
    slider(bar, 'beam angle', { min: 35, max: 75, step: 1, value: 49, format: v => `${v}°` },
      v => { incidence = v * Math.PI / 180; draw(); });

    const view = makeCanvas(figure, { aspect: 0.56, minHeight: 280 }, () => draw());
    const overlay = makeOverlay(figure);
    const nD = nGlass(0.5876);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();

      const side = Math.min(w * 0.3, (h * 0.6) / 0.866);
      const cx = w * 0.36;
      const baseY = h * 0.66;
      const A = [cx, baseY - side * 0.866];
      const B = [cx - side / 2, baseY];
      const C = [cx + side / 2, baseY];

      ctx.fillStyle = 'rgba(46, 111, 216, 0.08)';
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // incoming beam hits the middle of the left face, at the chosen angle from its normal
      const inward = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
      const angle = Math.PI / 6 - incidence;
      const d = [Math.cos(angle), Math.sin(angle)];
      const P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      const startS = (P[0] - 8) / d[0];
      const start = [P[0] - d[0] * startS, P[1] - d[1] * startS];

      const laser = source === 'laser';
      ctx.strokeStyle = laser ? wavelengthColor(650) : 'rgba(17, 17, 17, 0.75)';
      ctx.lineWidth = 2.5;
      line(ctx, start[0], start[1], P[0], P[1]);
      overlay.label('source', laser ? 'red laser: one wavelength' : 'white light: every colour', 12, h - 16, { color: INK });

      const wavelengths = laser ? [650] : Array.from({ length: 61 }, (_, i) => 400 + i * 5);
      const faceNormalAB = [-inward[0], -inward[1]];
      const faceNormalAC = [Math.cos(-Math.PI / 6), Math.sin(-Math.PI / 6)];
      let violetEnd = null;
      let redEnd = null;

      wavelengths.forEach(nm => {
        const n = nD + exaggerate * (nGlass(nm / 1000) - nD);
        const inside = refract(d, faceNormalAB, 1 / n);
        if (!inside) return;
        const s = hitSegment(P, inside, A, C);
        if (s === null) return;
        const Q = [P[0] + inside[0] * s, P[1] + inside[1] * s];
        const out = refract(inside, faceNormalAC, n);
        ctx.strokeStyle = wavelengthColor(nm, laser ? 1 : 0.35);
        ctx.lineWidth = laser ? 2.5 : 1.2;
        line(ctx, P[0], P[1], Q[0], Q[1]);
        if (!out) return;
        // where the ray leaves the frame (right or bottom edge)
        const sRight = out[0] > 0 ? (w - 4 - Q[0]) / out[0] : Infinity;
        const sBottom = out[1] > 0 ? (h - 4 - Q[1]) / out[1] : Infinity;
        const sEdge = Math.min(sRight, sBottom);
        const edge = [Q[0] + out[0] * sEdge, Q[1] + out[1] * sEdge];
        ctx.strokeStyle = wavelengthColor(nm, laser ? 1 : 0.85);
        ctx.lineWidth = laser ? 2.5 : 2;
        line(ctx, Q[0], Q[1], edge[0], edge[1]);
        if (violetEnd === null) violetEnd = edge;
        redEnd = edge;
      });

      // Colour names beside the ends of the fan, on the outside: red above it, violet below
      if (!laser && violetEnd && redEnd) {
        const place = (end, below) => {
          const x = Math.min(end[0], w - 8) - 6;
          const y = Math.max(12, Math.min(h - 12, end[1] + (below ? 16 : -16)));
          return [x, y];
        };
        const [rx, ry] = place(redEnd, false);
        const [vx, vy] = place(violetEnd, true);
        overlay.label('red', 'red', rx, ry, { align: 'right', color: INK });
        overlay.label('violet', 'violet', vx, vy, { align: 'right', color: INK });
      }
      overlay.label('index', `glass: $n = ${nGlass(0.4).toFixed(3)}$ for violet, $${nGlass(0.7).toFixed(3)}$ for red`, 12, 16, { color: INK });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // A laser line, and the spectrum of a square pulse
  // ---------------------------------------------------------------------------

  function spectrum(figure) {
    let source = 'pulse';
    let cycles = 8;
    const bar = makeControls(figure);
    segmented(bar, [['laser', 'laser left on'], ['pulse', 'one square pulse']], source,
      value => { source = value; draw(); });
    slider(bar, 'pulse length', { min: 2, max: 24, step: 1, value: cycles, format: v => `${v} cycles` },
      v => { cycles = v; draw(); });
    const view = makeCanvas(figure, { aspect: 0.62, minHeight: 320 }, () => draw());
    const overlay = makeOverlay(figure);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const left = 14;
      const right = w - 14;
      const plotW = right - left;
      const laser = source === 'laser';

      // Top: field over time, the carrier under a square on/off window
      const midT = h * 0.25;
      const ampT = h * 0.14;
      const shown = 32;                       // carrier cycles across the top panel
      const onFrom = (shown - cycles) / 2;
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      line(ctx, left, midT, right, midT);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      plot(ctx, left, right, x => {
        const c = ((x - left) / plotW) * shown;
        const on = laser || (c >= onFrom && c <= onFrom + cycles);
        return midT - ampT * (on ? Math.cos(2 * Math.PI * c) : 0);
      }, 1);
      overlay.label('top', laser ? 'field over time: $\\cos(2\\pi f_c t)$, forever' : 'field over time: a square pulse lasting $T$', left, 14);

      // Bottom: spectrum, frequencies from fc - fc/2 to fc + fc/2
      const baseF = h - 28;
      const topF = h * 0.52;
      const fx = f => left + (f - 0.5) * plotW;
      ctx.strokeStyle = FAINT;
      line(ctx, left, baseF, right, baseF);
      overlay.label('bottom', 'spectrum: how much of each frequency', left, topF - 12);
      overlay.label('fc', '$f_c$', fx(1), baseF + 14, { align: 'center', color: INK });
      overlay.label('faxis', 'frequency $f$ →', right, baseF + 14, { align: 'right' });

      ctx.strokeStyle = E_COLOR;
      ctx.fillStyle = 'rgba(209, 69, 59, 0.12)';
      ctx.lineWidth = 2;
      if (laser) {
        line(ctx, fx(1), baseF, fx(1), topF + 8);
        dot(ctx, fx(1), topF + 8, 3.5, E_COLOR);
        overlay.label('note', 'one sharp line at $f_c$', fx(1) + 10, topF + 16, { color: E_COLOR });
      } else {
        // |sinc| with the pulse length T = cycles / fc
        ctx.beginPath();
        ctx.moveTo(left, baseF);
        for (let x = left; x <= right; x += 1) {
          const df = (x - left) / plotW - 0.5;
          ctx.lineTo(x, baseF - (baseF - topF - 8) * Math.abs(sinc(df * cycles)));
        }
        ctx.lineTo(right, baseF);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        overlay.label('note', 'a sinc: main lobe $\\approx 2/T$ wide', right, topF + 12, { align: 'right', color: E_COLOR });
      }
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // A data signal on a laser, and its spectrum (a sum of sincs)
  // ---------------------------------------------------------------------------

  function modulation(figure) {
    const bits = [1, 0, 1, 1, 0, 1, 0, 0];
    const cyclesPerBit = 6;
    const bar = makeControls(figure);
    const group = el('div', 'viz-bits');
    const label = el('span', 'viz-legend', 'bits');
    bits.forEach((bit, i) => {
      const button = el('button', 'viz-bit', String(bit));
      button.type = 'button';
      button.setAttribute('aria-pressed', String(bit === 1));
      button.setAttribute('aria-label', `bit ${i + 1}`);
      button.addEventListener('click', () => {
        bits[i] = 1 - bits[i];
        button.textContent = String(bits[i]);
        button.setAttribute('aria-pressed', String(bits[i] === 1));
        draw();
      });
      group.appendChild(button);
    });
    bar.append(label, group);
    legend(bar, [[INK, 'data $m(t)$'], [MUTED, 'laser'], [E_COLOR, 'sent signal and its spectrum']]);
    const view = makeCanvas(figure, { aspect: 0.82, minHeight: 560, maxHeight: 620 }, () => draw());
    const overlay = makeOverlay(figure);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const left = 14;
      const right = w - 14;
      const plotW = right - left;
      const bitW = plotW / bits.length;
      const m = x => bits[Math.min(bits.length - 1, Math.floor((x - left) / bitW))];
      const carrier = x => Math.cos(2 * Math.PI * cyclesPerBit * (x - left) / bitW);
      // Each row: a label line, then the trace. Row 1 also has the bit values under it.
      const rowAmp = Math.min(32, h * 0.05);
      const labelGap = 18;
      const rows = [];
      let y = 18 + labelGap + rowAmp;
      rows.push(y);
      y += rowAmp + 22 + labelGap + 14 + rowAmp;  // bit values, then the next label
      rows.push(y);
      y += rowAmp + labelGap + 14 + rowAmp;
      rows.push(y);

      // bit slots, shaded only around the traces so the row labels sit on plain paper
      ctx.fillStyle = 'rgba(17, 17, 17, 0.035)';
      bits.forEach((bit, i) => {
        if (i % 2 !== 0) return;
        rows.forEach(row => ctx.fillRect(left + i * bitW, row - rowAmp - 4, bitW, 2 * rowAmp + 8));
      });

      // 1. data signal m(t), a step between 0 and 1
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      plot(ctx, left, right, x => rows[0] + rowAmp - 2 * rowAmp * m(x), 1);
      overlay.label('row0', 'data $m(t)$: slow, one value per bit', left + 4, rows[0] - rowAmp - labelGap);
      bits.forEach((bit, i) => overlay.label(`b${i}`, String(bit), left + (i + 0.5) * bitW, rows[0] + rowAmp + 12, { align: 'center', color: INK }));

      // 2. the laser
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.5)';
      ctx.lineWidth = 1.2;
      plot(ctx, left, right, x => rows[1] - rowAmp * carrier(x), 1);
      overlay.label('row1', 'laser $\\cos(2\\pi f_c t)$: fast, the carrier', left + 4, rows[1] - rowAmp - labelGap);

      // 3. what's sent: the product
      ctx.strokeStyle = E_COLOR;
      ctx.lineWidth = 1.4;
      plot(ctx, left, right, x => rows[2] - rowAmp * m(x) * carrier(x), 1);
      overlay.label('row2', 'sent: $m(t)\\cos(2\\pi f_c t)$', left + 4, rows[2] - rowAmp - labelGap);
      overlay.label('time', 'time $t$ →', right, rows[2] + rowAmp + 12, { align: 'right' });

      // 4. spectrum around fc: |S1(f)| times |sum of phases|, with u = (f - fc) T
      const baseF = h - 26;
      const topF = rows[2] + rowAmp + 32 + labelGap + 10;
      const span = 4;                                 // show fc ± 4/T
      const ux = x => ((x - left) / plotW) * 2 * span - span;
      const ones = bits.reduce((a, b) => a + b, 0);
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      line(ctx, left, baseF, right, baseF);
      overlay.label('row3', 'spectrum $\\lvert S(f) \\rvert$ around $f_c$', left + 4, topF - labelGap);
      [-2, -1, 1, 2].forEach(u => {
        const x = left + ((u + span) / (2 * span)) * plotW;
        // on narrow screens, short labels relative to f_c so neighbours don't collide
        const tick = w < 560 ? `$${u > 0 ? '+' : '-'}${Math.abs(u)}/T$` : `$f_c ${u > 0 ? '+' : '-'} ${Math.abs(u)}/T$`;
        overlay.label(`u${u}`, tick, x, baseF + 14, { align: 'center' });
      });
      overlay.label('fc', '$f_c$', left + plotW / 2, baseF + 14, { align: 'center', color: INK });

      if (ones > 0) {
        const scale = (baseF - topF) / ones;
        // dashed: one bit's sinc times the number of ones (the most the sum can reach)
        ctx.strokeStyle = 'rgba(17, 17, 17, 0.4)';
        ctx.setLineDash([4, 4]);
        plot(ctx, left, right, x => baseF - scale * ones * Math.abs(sinc(ux(x))), 1);
        ctx.setLineDash([]);
        // solid: the actual sum, |sinc(u)| times |sum over ones of e^{-i 2 pi u k}|
        ctx.strokeStyle = E_COLOR;
        ctx.fillStyle = 'rgba(209, 69, 59, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left, baseF);
        for (let x = left; x <= right; x += 1) {
          const u = ux(x);
          let re = 0, im = 0;
          bits.forEach((bit, k) => {
            if (!bit) return;
            re += Math.cos(-2 * Math.PI * u * k);
            im += Math.sin(-2 * Math.PI * u * k);
          });
          ctx.lineTo(x, baseF - scale * Math.abs(sinc(u)) * Math.hypot(re, im));
        }
        ctx.lineTo(right, baseF);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        overlay.label('empty', 'all zeros: nothing is sent', left + plotW / 2, (topF + baseF) / 2, { align: 'center' });
      }
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // Adding more and more nearby frequencies
  // ---------------------------------------------------------------------------

  function addFrequencies(figure) {
    let count = 2;
    const bar = makeControls(figure);
    slider(bar, 'frequencies added', { min: 1, max: 40, step: 1, value: count, format: v => `${v}` },
      v => { count = v; draw(); });
    const view = makeCanvas(figure, { aspect: 0.42, minHeight: 240, maxHeight: 360 }, () => draw());
    const overlay = makeOverlay(figure);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const left = 10;
      const right = w - 10;
      const plotW = right - left;
      const mid = h * 0.58;
      const amp = h * 0.3;
      const centre = left + plotW / 2;
      const lambda0 = 12;                       // carrier wavelength, px
      const repeat = plotW * 0.48;              // the pattern repeats every 1/Δf
      const k0 = 2 * Math.PI / lambda0;
      const dk = 2 * Math.PI / repeat;

      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      line(ctx, left, mid, right, mid);

      // sum of count cosines at k0 + (j - (count-1)/2) dk, all in step at the centre
      const sum = u => {
        let total = 0;
        for (let j = 0; j < count; j++) total += Math.cos((k0 + (j - (count - 1) / 2) * dk) * u);
        return total / count;
      };
      const envelope = u => {
        const s = Math.sin(dk * u / 2);
        return Math.abs(s) < 1e-9 ? 1 : Math.abs(Math.sin(count * dk * u / 2) / (count * s));
      };

      if (count > 1) {
        ctx.strokeStyle = 'rgba(17, 17, 17, 0.3)';
        ctx.setLineDash([4, 4]);
        for (const sign of [1, -1]) plot(ctx, left, right, x => mid - sign * amp * envelope(x - centre));
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      plot(ctx, left, right, x => mid - amp * sum(x - centre), 1);

      // the frequencies being added, as a small spectrum in the corner
      const sx = right - 120;
      const sy = 30;
      ctx.strokeStyle = FAINT;
      line(ctx, sx, sy, sx + 110, sy);
      ctx.strokeStyle = E_COLOR;
      ctx.lineWidth = 1.5;
      for (let j = 0; j < count; j++) {
        const x = sx + 55 + (j - (count - 1) / 2) * 2.6;
        line(ctx, x, sy, x, sy - 14);
      }
      overlay.label('spec', 'spectrum', sx + 55, sy + 12, { align: 'center' });
      const title = count === 1 ? 'one frequency: a pure wave'
        : count === 2 ? 'two frequencies: beats'
        : count < 6 ? `${count} frequencies`
        : `${count} frequencies: isolated pulses`;
      overlay.label('title', title, left + 4, 16, { color: INK });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // Phase velocity and group velocity of a pulse
  // ---------------------------------------------------------------------------

  function pulse(figure) {
    const media = {
      vacuum: { vp: 70, vg: 70, beta: 0, label: 'vacuum: $v_g = v_p$' },
      glass: { vp: 70, vg: 45, beta: 0, label: 'glass: $v_g < v_p$' },
      spread: { vp: 70, vg: 45, beta: 380, label: 'glass, with spreading' },
    };
    let medium = media.glass;
    let crest = null;
    let cycleStart = 0;
    const bar = makeControls(figure);
    const anim = animate(figure, bar, t => draw(t));
    segmented(bar, [['vacuum', 'vacuum'], ['glass', 'glass'], ['spread', 'glass + spreading']], 'glass',
      value => { medium = media[value]; anim.t = 0; crest = null; anim.redraw(); });
    legend(bar, [[E_COLOR, 'crest (phase velocity $v_p$)'], [INK, 'envelope (group velocity $v_g$)']]);

    const view = makeCanvas(figure, { aspect: 0.4, minHeight: 220, maxHeight: 340 }, () => draw(anim.t));
    const overlay = makeOverlay(figure);

    const lambda0 = 26;
    const k0 = (2 * Math.PI) / lambda0;
    const sigmaZ = 46;
    const sigmaK = 1 / sigmaZ;
    const count = 41;
    const comps = Array.from({ length: count }, (_, j) => {
      const dk = (j - (count - 1) / 2) * sigmaK * 0.18;
      return { dk, a: Math.exp(-0.5 * (dk / sigmaK) ** 2) };
    });
    const total = comps.reduce((sum, c) => sum + c.a, 0);

    function draw(t) {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const { vp, vg, beta } = medium;
      const left = 10;
      const right = w - 10;
      const mid = h * 0.54;
      const amp = h * 0.32;
      const zStart = (right - left) * 0.14;
      const travel = (right - left) * 0.72;
      const period = travel / vg;
      const cycle = Math.floor(t / period);
      if (cycle !== cycleStart) { cycleStart = cycle; crest = null; }
      const tt = t - cycle * period;
      const omega0 = vp * k0;

      const field = z => {
        let re = 0, im = 0;
        for (const { dk, a } of comps) {
          const k = k0 + dk;
          const omega = omega0 + vg * dk + 0.5 * beta * dk * dk;
          const phase = k * (z - zStart) - omega * tt;
          re += a * Math.cos(phase);
          im += a * Math.sin(phase);
        }
        return [re / total, Math.hypot(re, im) / total];
      };

      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      line(ctx, left, mid, right, mid);

      const samples = [];
      for (let x = left; x <= right; x += 2) samples.push([x, ...field(x - left)]);

      // envelope
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
      ctx.setLineDash([4, 4]);
      for (const sign of [1, -1]) {
        ctx.beginPath();
        samples.forEach(([x, , env], i) => { const yy = mid - sign * amp * env; if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); });
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // field
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      samples.forEach(([x, value], i) => { const yy = mid - amp * value; if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); });
      ctx.stroke();

      // envelope centre moves at v_g
      const centre = zStart + vg * tt;
      const width = sigmaZ * Math.sqrt(1 + (beta * tt / (sigmaZ * sigmaZ)) ** 2);
      const peak = field(centre)[1];
      ctx.fillStyle = INK;
      ctx.beginPath();
      const tipY = mid - amp * peak - 8;
      ctx.moveTo(left + centre, tipY);
      ctx.lineTo(left + centre - 6, tipY - 10);
      ctx.lineTo(left + centre + 6, tipY - 10);
      ctx.closePath();
      ctx.fill();

      // follow one crest of the carrier: it moves at v_p, so it drifts through the envelope
      const rel = m => m * lambda0 + (vp - vg) * tt;
      const reach = 2 * width;
      if (crest === null) crest = Math.round((-0.6 * width - (vp - vg) * tt) / lambda0);
      if (rel(crest) > reach) crest = Math.ceil((-reach - (vp - vg) * tt) / lambda0);
      const zc = centre + rel(crest);
      if (zc > 0 && zc < right - left) dot(ctx, left + zc, mid - amp * field(zc)[0], 5, E_COLOR);

      overlay.label('medium', medium.label, left + 4, 16, { color: INK });
      overlay.label('ratio', `$v_g / v_p = ${(vg / vp).toFixed(2)}$`, right - 4, 16, { align: 'right' });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // Dispersion of standard single-mode fibre against wavelength
  // ---------------------------------------------------------------------------

  // D(λ) = S0/4 (λ − λ0⁴/λ³), in ps/(nm·km), with λ in nm
  const S0 = 0.092;
  const LAMBDA0 = 1310;
  const fibreD = lambda => (S0 / 4) * (lambda - LAMBDA0 ** 4 / lambda ** 3);

  function dispersionCurve(figure) {
    const view = makeCanvas(figure, { aspect: 0.55, minHeight: 280 }, () => draw());
    const overlay = makeOverlay(figure);
    const lMin = 1200;
    const lMax = 1650;
    const dMin = -15;
    const dMax = 25;

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const left = 56;
      const right = w - 16;
      const top = 30;
      const bottom = h - 52;
      const X = l => left + ((l - lMin) / (lMax - lMin)) * (right - left);
      const Y = d => bottom - ((d - dMin) / (dMax - dMin)) * (bottom - top);

      // bands
      const band = (from, to, name) => {
        ctx.fillStyle = 'rgba(46, 111, 216, 0.1)';
        ctx.fillRect(X(from), top, X(to) - X(from), bottom - top);
        overlay.label(`band-${name}`, name, (X(from) + X(to)) / 2, bottom - 12, { align: 'center', color: B_COLOR });
      };
      band(1260, 1360, 'O-band');
      band(1530, 1565, 'C-band');

      // grid and axis labels
      ctx.lineWidth = 1;
      for (let d = -10; d <= 20; d += 10) {
        ctx.setLineDash(d === 0 ? [] : [2, 4]);
        ctx.strokeStyle = d === 0 ? 'rgba(17, 17, 17, 0.5)' : FAINT;
        line(ctx, left, Y(d), right, Y(d));
        overlay.label(`y${d}`, `$${d}$`, left - 8, Y(d), { align: 'right' });
      }
      ctx.setLineDash([]);
      for (let l = 1200; l <= 1600; l += 100) overlay.label(`x${l}`, `$${l}$`, X(l), bottom + 14, { align: 'center' });
      overlay.label('xlabel', 'wavelength $\\lambda$ (nm)', right, bottom + 38, { align: 'right' });
      overlay.label('ylabel', '$D$ (ps/(nm·km))', left - 8, top - 16);

      // the curve
      ctx.strokeStyle = E_COLOR;
      ctx.lineWidth = 2.2;
      plot(ctx, X(lMin), X(lMax), x => Y(fibreD(lMin + ((x - left) / (right - left)) * (lMax - lMin))), 1);

      // markers
      dot(ctx, X(1310), Y(0), 5, INK);
      overlay.label('m1310', '$D = 0$ at $1310$ nm', X(1310) + 8, Y(0) + 14, { color: INK });
      const d1550 = fibreD(1550);
      dot(ctx, X(1550), Y(d1550), 5, INK);
      overlay.label('m1550', `$D \\approx ${d1550.toFixed(0)}$ at $1550$ nm`, X(1550) - 14, Y(d1550) - 22, { align: 'right', color: INK });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------
  // Bits blurring together as they travel down fibre
  // ---------------------------------------------------------------------------

  function bitSpreading(figure) {
    const bits = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1];
    const slot = 20;            // ps per bit at 50 Gb/s
    const sigma0 = 5;           // ps, starting pulse width
    const bandwidth = 0.4;      // nm of spectrum at 50 Gb/s
    let lambda = 1550;
    let distance = 2;
    const bar = makeControls(figure);
    segmented(bar, [[1310, '1310 nm'], [1550, '1550 nm']], lambda, value => { lambda = value; draw(); });
    slider(bar, 'distance', { min: 0, max: 10, step: 0.5, value: distance, format: v => `${v} km` },
      v => { distance = v; draw(); });
    const view = makeCanvas(figure, { aspect: 0.42, minHeight: 250, maxHeight: 360 }, () => draw());
    const overlay = makeOverlay(figure);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      overlay.begin();
      const narrow = w < 560;
      const left = 52;             // room for the "sent" and "read" labels
      const right = w - 14;
      const top = narrow ? 96 : 76;
      const bottom = h - 34;
      const span = bits.length * slot;
      const X = t => left + (t / span) * (right - left);
      const Y = p => bottom - p * (bottom - top);

      const D = Math.abs(fibreD(lambda));
      const spread = D * distance * bandwidth;                 // ps
      const sigma = Math.sqrt(sigma0 ** 2 + (spread / 2) ** 2);
      const power = t => bits.reduce((sum, bit, k) => {
        if (!bit) return sum;
        const dt = t - (k + 0.5) * slot;
        return sum + (sigma0 / sigma) * Math.exp(-(dt * dt) / (2 * sigma * sigma));
      }, 0);

      // bit slots
      bits.forEach((bit, k) => {
        if (k % 2 === 0) {
          ctx.fillStyle = 'rgba(17, 17, 17, 0.035)';
          ctx.fillRect(X(k * slot), top - 18, X(slot) - X(0), bottom - top + 18);
        }
      });

      // decision threshold
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.4)';
      ctx.setLineDash([4, 4]);
      line(ctx, left, Y(0.5), right, Y(0.5));
      ctx.setLineDash([]);

      // received signal
      ctx.strokeStyle = E_COLOR;
      ctx.fillStyle = 'rgba(209, 69, 59, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left, bottom);
      for (let x = left; x <= right; x += 1) ctx.lineTo(x, Y(Math.min(1.15, power(((x - left) / (right - left)) * span))));
      ctx.lineTo(right, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // sent bits (top) and what the receiver reads at each slot's centre (bottom)
      let errors = 0;
      bits.forEach((bit, k) => {
        const read = power((k + 0.5) * slot) > 0.5 ? 1 : 0;
        if (read !== bit) errors++;
        const x = X((k + 0.5) * slot);
        overlay.label(`sent${k}`, String(bit), x, top - 28, { align: 'center', color: INK });
        overlay.label(`read${k}`, String(read), x, bottom + 14, { align: 'center', color: read === bit ? MUTED : E_COLOR });
      });
      overlay.label('sentLabel', 'sent', 8, top - 28);
      overlay.label('readLabel', 'read', 8, bottom + 14);
      overlay.label('spread', `$\\Delta\\tau = D\\,L\\,\\Delta\\lambda \\approx ${spread.toFixed(1)}$ ps (a bit is $20$ ps)`,
        narrow ? 8 : right, narrow ? 36 : 14, { align: narrow ? 'left' : 'right', color: INK });
      overlay.label('errors', errors ? `${errors} bit${errors > 1 ? 's' : ''} read wrong` : 'every bit read correctly', 8, 14, { color: errors ? E_COLOR : INK });
      overlay.end();
    }
  }

  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // Ring resonances, the shared bus, and the nearby-heater experiment
  // ---------------------------------------------------------------------------

  function ringLaps(figure) {
    const bar = makeControls(figure);
    let waves = 8;
    const view = makeCanvas(figure, { aspect: 0.42, minHeight: 290, maxHeight: 340 }, draw);
    slider(bar, 'waves per lap', { min: 8, max: 9, step: 0.01, value: waves, format: x => x.toFixed(2) },
      x => { waves = x; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const left = 56, right = w - 18, dy = h / 6;
      const field = (x, lap) => Math.cos(2 * Math.PI * waves * (lap + (x - left) / (right - left)));
      for (let i = 0; i <= 4; i++) {
        const y = i === 4 ? 4.92 * dy : (i + 0.55) * dy;
        const Y = x => y - dy * 0.22 * (i === 4
          ? field(x, 0) + field(x, 1) + field(x, 2) + field(x, 3) : field(x, i));
        ctx.strokeStyle = FAINT;
        ctx.lineWidth = 1;
        line(ctx, left, y, right, y);
        text(ctx, i === 4 ? 'sum' : 'lap ' + (i + 1), 8, y + 4, { color: i === 4 ? INK : MUTED });
        ctx.strokeStyle = i === 4 ? INK : E_COLOR;
        ctx.lineWidth = i === 4 ? 2 : 1.6;
        plot(ctx, left, right, Y, 0.5);
        dot(ctx, left, Y(left), 3, ctx.strokeStyle);
        dot(ctx, right, Y(right), 3, ctx.strokeStyle);
      }
    }
  }

  // The plots share linear axes. Return both maps so markers use the curve's scale.
  function ringAxes(view, top, bottom, limit, xmin, xmax, title) {
    const { ctx, w } = view;
    const left = 39, right = w - 23;
    const X = v => left + (right - left) * (v - xmin) / (xmax - xmin);
    const Y = v => bottom - (bottom - top) * v / limit;
    ctx.strokeStyle = FAINT;
    ctx.lineWidth = 1;
    for (const v of [0, limit]) {
      line(ctx, left, Y(v), right, Y(v));
      text(ctx, String(v), left - 7, Y(v) + 4, { align: 'right' });
    }
    text(ctx, title, left, top - 17, { color: INK });
    function curve(fn, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      plot(ctx, left, right, x => Y(fn(xmin + (x - left) / (right - left) * (xmax - xmin))), 0.5);
    }
    return { X, Y, curve };
  }

  // Symmetric slab, distances in nm. Matching E and its slope at the edge
  // gives u = V cos(u) for TE0 and u = V sin(u) for TE1. The selected
  // thicknesses keep TE0 alone or TE0 and TE1 guided over the slider range.
  function slabMode(wavelength, order = 0, claddingIndex = 1.44) {
    const silicon = 3.48, halfWidth = order ? 160 : 80;
    const shape = order ? Math.sin : Math.cos;
    function solve(lambda) {
      const k = 2 * Math.PI / lambda;
      const V = k * halfWidth * Math.sqrt(silicon ** 2 - claddingIndex ** 2);
      let lo = order * Math.PI / 2, hi = lo + Math.PI / 2;
      for (let i = 0; i < 48; i++) {
        const u = (lo + hi) / 2;
        if (u < V * shape(u)) lo = u;
        else hi = u;
      }
      const u = (lo + hi) / 2;
      return { u, beta: Math.sqrt((silicon * k) ** 2 - (u / halfWidth) ** 2) };
    }
    const { u, beta } = solve(wavelength);
    const decay = Math.sqrt(beta ** 2 - (2 * Math.PI * claddingIndex / wavelength) ** 2);
    // Coordinate measured from the centre. Each tail starts at its own edge.
    function field(x) {
      if (Math.abs(x) <= halfWidth) return shape(u * x / halfWidth);
      return shape(Math.sign(x) * u) * Math.exp(-decay * (Math.abs(x) - halfWidth));
    }
    // n_g = c dβ/dω = -(λ²/2π) dβ/dλ with constant material indices.
    const step = 0.1;
    const slope = (solve(wavelength + step).beta - solve(wavelength - step).beta) / (2 * step);
    return { halfWidth, field, decay, groupIndex: -(wavelength ** 2) * slope / (2 * Math.PI) };
  }

  function evanescentField(figure) {
    const bar = makeControls(figure);
    const indices = { glass: 1.44, air: 1 };
    let wavelength = 1310, order = 0, cladding = 'glass';
    let mode = slabMode(wavelength, order, indices[cladding]);
    const anim = animate(figure, bar, draw);
    const view = makeCanvas(figure, { aspect: 0.55, minHeight: 304, maxHeight: 394 }, anim.redraw);
    function updateMode() {
      mode = slabMode(wavelength, order, indices[cladding]);
      anim.redraw();
    }
    segmented(bar, [[0, '160 nm · TE₀'], [1, '320 nm · TE₁']], order, value => {
      order = value;
      anim.t = 0;
      updateMode();
    });
    segmented(bar, [['glass', 'glass'], ['air', 'air']], cladding, value => {
      cladding = value;
      updateMode();
    });
    slider(bar, 'wavelength', { min: 1200, max: 1600, step: 10, value: wavelength,
      format: v => v + ' nm' }, value => {
      wavelength = value;
      updateMode();
    });

    function draw(t) {
      const { ctx, w, h } = view;
      const { halfWidth, field, decay, groupIndex } = mode;
      const left = 22, right = w - 22, top = 40, bottom = h - 69;
      const X = x => w / 2 + x * (right - left) / 800;
      const mid = (top + bottom) / 2, peak = (bottom - top) / 2 - 24;
      const phase = Math.cos(2 * Math.PI * t / 3);
      const Y = x => mid - peak * field(x) * phase;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = GLASS;
      ctx.fillRect(X(-halfWidth), top, X(halfWidth) - X(-halfWidth), bottom - top);
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      for (const edge of [-halfWidth, halfWidth]) line(ctx, X(edge), top, X(edge), bottom);
      line(ctx, left, mid, right, mid);
      text(ctx, 'electric field', left, 21, { color: INK });
      text(ctx, order ? 'TE₁ · 1 node' : 'TE₀ · 0 nodes', right, 21, { align: 'right', color: INK });
      for (const sign of [-1, 1]) {
        text(ctx, cladding, X(sign * (400 + halfWidth) / 2), top + 15, { align: 'center' });
      }
      text(ctx, w < 370 ? 'Si' : 'silicon', X(0), top + 15, { align: 'center', color: INK });

      // The profile's two extremes distinguish a permanent node from the
      // instant when the entire oscillating field goes through zero.
      ctx.setLineDash([3, 4]);
      for (const sign of [-1, 1]) {
        sampleLine(ctx, 401, i => X(2 * i - 400),
          i => mid + sign * peak * field(2 * i - 400), MUTED, 1);
      }
      ctx.setLineDash([]);
      sampleLine(ctx, 401, i => X(2 * i - 400), i => Y(2 * i - 400), INK, 2.2);
      if (order) {
        dot(ctx, X(0), mid, 5, INK);
        dot(ctx, X(0), mid, 2.5, '#fffff8');
      }
      for (const [x, color] of [[halfWidth, E_COLOR], [halfWidth + 100, B_COLOR]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        line(ctx, X(x), mid, X(x), Y(x));
        dot(ctx, X(x), Y(x), 4.5, color);
      }
      for (const x of [-400, -200, 0, 200, 400]) {
        text(ctx, String(x), X(x), bottom + 14, { align: 'center' });
      }
      text(ctx, 'position across the slab (nm)', w / 2, bottom + 32, { align: 'center' });
      text(ctx, Math.round(Math.exp(-100 * decay) * 100) + '% at 100 nm', 12, h - 11, { color: B_COLOR });
      text(ctx, 'group index ' + groupIndex.toFixed(2), w - 12, h - 11, { align: 'right', color: INK });
    }
  }

  function ringPower(figure) {
    const bar = makeControls(figure);
    let loss = 10;
    const view = makeCanvas(figure, { aspect: 0.5, minHeight: 325, maxHeight: 390 }, draw);
    slider(bar, 'loss per lap', { min: 0, max: 25, step: 1, value: loss, format: x => x + '%' },
      x => { loss = x; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const a = Math.sqrt(1 - loss / 100), t = Math.sqrt(0.9);
      // |1 - at exp(i phi)|^2, with phi measured relative to resonance.
      const den = phi => (1 - a * t) ** 2 + 2 * a * t * (1 - Math.cos(phi));
      const inside = phi => 0.1 / den(phi);
      const through = phi => 1 - loss / 100 * inside(phi);
      const top = ringAxes(view, 38, h / 2 - 18, 1, -0.7, 0.7, 'through / input');
      const lower = ringAxes(view, h / 2 + 33, h - 48, 40, -0.7, 0.7, 'circulating / input');
      top.curve(through, INK);
      lower.curve(inside, E_COLOR);
      for (const [axis, fn, color] of [[top, through, INK], [lower, inside, E_COLOR]]) {
        dot(ctx, axis.X(0), axis.Y(fn(0)), 3.5, color);
        text(ctx, fn(0).toFixed(2), w - 23, axis === top ? 21 : h / 2 + 16, { align: 'right', color });
      }
      for (const x of [-0.6, 0, 0.6]) text(ctx, x.toString(), lower.X(x), h - 31, { align: 'center' });
      text(ctx, 'phase from resonance (rad)', lower.X(0), h - 10, { align: 'center' });
    }
  }

  // Local approximation for the two bit levels: 340 pm full width, 65 pm shift.
  const ringDip = pm => 1 - 1 / (1 + (pm / 170) ** 2);
  function ringBits(figure) {
    const bar = makeControls(figure);
    let offset = 100;
    const view = makeCanvas(figure, { aspect: 0.43, minHeight: 282, maxHeight: 360 }, draw);
    slider(bar, 'midpoint', { min: -400, max: 400, step: 5, value: offset, format: x => x + ' pm' },
      x => { offset = x; draw(); });
    legend(bar, [[B_COLOR, '0.4 V'], [E_COLOR, '1.7 V']]);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const { X, Y, curve } = ringAxes(view, 40, h - 72, 1, -650, 650, 'through / input');
      const low = x => ringDip(x - offset + 32.5);
      const high = x => ringDip(x - offset - 32.5);
      ctx.strokeStyle = MUTED;
      ctx.setLineDash([4, 3]);
      line(ctx, X(0), Y(0), X(0), Y(1));
      ctx.setLineDash([]);
      curve(low, B_COLOR);
      curve(high, E_COLOR);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      line(ctx, X(0), Y(low(0)), X(0), Y(high(0)));
      dot(ctx, X(0), Y(low(0)), 4, B_COLOR);
      dot(ctx, X(0), Y(high(0)), 4, E_COLOR);
      text(ctx, 'laser', X(0), h - 55, { align: 'center', color: INK });
      for (const v of [-500, 500]) text(ctx, String(v), X(v), h - 55, { align: 'center' });
      text(ctx, 'wavelength from laser (pm)', X(0), h - 34, { align: 'center' });
      const gap = Math.abs(high(0) - low(0));
      text(ctx, 'power difference = ' + (gap * 100).toFixed(1) + '% of input', w / 2, h - 10,
        { align: 'center', color: INK });
    }
  }

  const ringColors = ['#b22b38', '#d96a23', '#ac880b', '#518032', '#158474', '#2867aa', '#6342aa', '#a04283'];
  const ringName = i => 'ABCDEFGH'[i];

  function ringBank(figure) {
    let count = 8;
    const bits = [1, 0, 1, 1, 0, 0, 1, 0];
    const bar = makeControls(figure);
    const buttons = el('div', 'viz-bits');
    bar.appendChild(buttons);
    const view = makeCanvas(figure, { aspect: 0.42, minHeight: 265, maxHeight: 320 }, draw);
    bits.forEach((bit, i) => {
      const button = el('button', 'viz-bit', String(bit));
      button.type = 'button';
      button.setAttribute('aria-label', 'Ring ' + ringName(i) + ' bit');
      button.setAttribute('aria-pressed', String(Boolean(bit)));
      button.addEventListener('click', () => {
        bits[i] = 1 - bits[i];
        button.textContent = String(bits[i]);
        button.setAttribute('aria-pressed', String(Boolean(bits[i])));
        draw();
      });
      buttons.appendChild(button);
    });
    slider(bar, 'rings passed', { min: 0, max: 8, step: 1, value: count, format: String },
      x => { count = x; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const dx = (w - 36) / 8, r = Math.min(24, dx * 0.34), bus = 41 + 2 * r;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      line(ctx, 6, bus, w - 8, bus);
      arrowHead(ctx, w - 4, bus, 0, 11, INK);
      const tap = 18 + count * dx;
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1;
      line(ctx, tap, bus, tap, bus + 22);
      arrowHead(ctx, tap, bus + 25, Math.PI / 2, 9, INK);
      text(ctx, count ? 'after ' + ringName(count - 1) : 'input', w / 2, bus + 40, { align: 'center', color: INK });
      const bottom = h - 30, height = bottom - bus - 58;
      ctx.strokeStyle = FAINT;
      line(ctx, 12, bottom, w - 12, bottom);
      bits.forEach((bit, i) => {
        const x = 18 + (i + 0.5) * dx;
        const color = ringColors[i];
        text(ctx, ringName(i), x, 20, { color, align: 'center' });
        ctx.strokeStyle = i < count ? color : FAINT;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, bus - r - 6, r, 0, Math.PI * 2);
        ctx.stroke();
        text(ctx, String(bit), x, bus - r - 2, { align: 'center', color: INK });
        // Ideal selective rings: ignore the tails of other resonances here.
        const power = i < count ? ringDip(100 + (bit ? 32.5 : -32.5)) : 1;
        ctx.fillStyle = FAINT;
        ctx.fillRect(x - 6, bottom - height, 12, height);
        ctx.fillStyle = color;
        ctx.fillRect(x - 6, bottom - height * power, 12, height * power);
        text(ctx, ringName(i), x, bottom + 18, { align: 'center', color });
      });
    }
  }

  function ringOrders(figure) {
    const bar = makeControls(figure);
    let fsr = 1.8;
    const view = makeCanvas(figure, { aspect: 0.38, minHeight: 235, maxHeight: 310 }, draw);
    slider(bar, 'FSR', { min: 1.4, max: 2.8, step: 0.01, value: fsr, format: x => x.toFixed(2) + ' THz' },
      x => { fsr = x; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const { X, Y, curve } = ringAxes(view, 60, h - 50, 1, -0.12, 2.92, '');
      text(ctx, 'through / input', 39, 20, { color: INK });
      // Periodic, critically coupled response, approximately 60 GHz wide.
      const through = f => {
        const s = Math.sin(Math.PI * f / fsr) / Math.sin(Math.PI * 0.03 / fsr);
        return s * s / (1 + s * s);
      };
      curve(through, INK);
      ringColors.forEach((color, i) => {
        const f = i * 0.4;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        line(ctx, X(f), Y(0), X(f), Y(1));
        ctx.setLineDash([]);
        dot(ctx, X(f), Y(through(f)), 4, color);
        text(ctx, ringName(i), X(f), Y(1) - 14, { align: 'center', color });
        text(ctx, f.toFixed(1), X(f), Y(0) + 18, { align: 'center' });
      });
      text(ctx, 'frequency from A (THz)', w / 2, h - 10, { align: 'center' });
    }
  }

  // Trace from the 2026-12-04 04:52:47 UTC nearby-heater TLC run (055bc821).
  // Selected 10 us means, spaced 0.5 ms apart and 0.05 ms around the peak.
  async function heaterRun(figure) {
    const link = figure.querySelector('a');
    let rows;
    try {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error(response.status);
      const csv = await response.text();
      rows = csv.trim().split('\n').slice(1).map(row => row.split(',').map(Number));
    } catch {
      figure.querySelector('.viz-stage').textContent = 'Couldn’t load the data. The CSV is linked below.';
      return;
    }
    let index = rows.findIndex(row => row[0] === 65.35);
    const bar = makeControls(figure);
    const view = makeCanvas(figure, { aspect: 0.68, minHeight: 438, maxHeight: 510 }, draw);
    slider(bar, 'time', { min: 0, max: rows.length - 1, step: 1, value: index,
      format: i => rows[i][0].toFixed(2) + ' ms' }, i => { index = i; draw(); });
    legend(bar, [[E_COLOR, 'A'], [B_COLOR, 'B']]);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const stride = (h - 38) / 3;
      const plots = [['heater (mW)', 15, 3], ['detuning (pm)', 600, 1], ['OMA / input', 0.3, 3]];
      const row = rows[index];
      plots.forEach(([label, limit, digits], i) => {
        const top = 40 + i * stride, bottom = (i + 1) * stride - 10;
        const { X, Y } = ringAxes(view, top, bottom, limit, rows[0][0], rows[rows.length - 1][0], label);
        ctx.strokeStyle = MUTED;
        line(ctx, X(row[0]), top, X(row[0]), bottom);
        [E_COLOR, B_COLOR].forEach((color, j) => {
          const col = 1 + 2 * i + j;
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = color;
          ctx.beginPath();
          for (const point of rows) ctx.lineTo(X(point[0]), Y(point[col]));
          ctx.stroke();
          dot(ctx, X(row[0]), Y(row[col]), 3.5, color);
          text(ctx, row[col].toFixed(digits), w - 23 - (1 - j) * 57, top - 17, { align: 'right', color });
        });
        if (i === 2) {
          for (const ms of [10, 40, 70, 100, 130]) text(ctx, String(ms), X(ms), bottom + 18, { align: 'center' });
          text(ctx, 'time (ms)', w / 2, h - 9, { align: 'center' });
        }
      });
    }
  }

  // Recorded samples are also linked in the captions for readers without JS.
  async function recordedFigure(figure, build) {
    const link = figure.querySelector('a');
    let data;
    try {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error(response.status);
      data = link.pathname.endsWith('.json') ? await response.json()
        : (await response.text()).trim().split('\n').slice(1).map(row => row.split(',').map(Number));
    } catch {
      figure.querySelector('.viz-stage').textContent = 'Couldn’t load this plot. The data is linked below.';
      return;
    }
    build(figure, data);
  }

  function tickLabels(view, X, ticks, label) {
    for (const v of ticks) text(view.ctx, String(v), X(v), view.h - 30, { align: 'center' });
    text(view.ctx, label, view.w / 2, view.h - 7, { align: 'center' });
  }

  function sampleLine(ctx, n, x, y, color, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < n; i++) ctx.lineTo(x(i), y(i));
    ctx.stroke();
  }

  function couplerGap(figure) {
    // coupling_rib160.json, kappa2_vs_gap_lambda0, 1310 nm. Interpolate only the drawn line.
    const gaps = [60, 80, 100, 120, 140, 160, 180, 200, 250, 300, 350, 400, 450, 500];
    const percent = [46.9473, 38.0795, 30.3009, 23.7741, 18.4605, 14.2257, 10.9004, 8.3178,
      4.1815, 2.0828, 1.0330, 0.5114, 0.2530, 0.1252];
    let index = 2;
    const view = makeCanvas(figure, { aspect: 0.5, minHeight: 287, maxHeight: 350 }, draw);
    slider(makeControls(figure), 'gap', { min: 0, max: gaps.length - 1, step: 1, value: index,
      format: i => gaps[i] + ' nm' }, i => { index = i; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const { X, Y } = ringAxes(view, 42, h - 48, 50, 50, 500, 'power transferred (%)');
      tickLabels(view, X, [100, 200, 300, 400, 500], 'gap (nm)');
      sampleLine(ctx, gaps.length, i => X(gaps[i]), i => Y(percent[i]), B_COLOR);
      for (let i = 0; i < gaps.length; i++) dot(ctx, X(gaps[i]), Y(percent[i]), 2.8, B_COLOR);
      dot(ctx, X(gaps[index]), Y(percent[index]), 5, E_COLOR);
      text(ctx, percent[index].toFixed(2) + '%', w - 23, 25, { align: 'right', color: E_COLOR });
      // Cross section of the two waveguides, drawn to the same scale as each other.
      const scale = Math.min(0.145, (w - 50) * 0.64 / 1300);
      const mid = w - 26 - 650 * scale, half = gaps[index] * scale / 2;
      const ends = [mid - half, mid + half], y = 88;
      ctx.fillStyle = GLASS;
      ctx.strokeStyle = B_COLOR;
      ctx.lineWidth = 1;
      for (const x of [ends[0] - 400 * scale, ends[1]]) {
        ctx.fillRect(x, y, 400 * scale, 160 * scale);
        ctx.strokeRect(x, y, 400 * scale, 160 * scale);
      }
      ctx.strokeStyle = E_COLOR;
      line(ctx, ends[0], y - 6, ends[1], y - 6);
      for (const x of ends) line(ctx, x, y - 9, x, y - 3);
      text(ctx, gaps[index] + ' nm', mid, y - 15, { align: 'center', color: E_COLOR });
    }
  }

  function thermalMemory(figure) {
    let duration = 4;
    const view = makeCanvas(figure, { aspect: 0.48, minHeight: 265, maxHeight: 340 }, draw);
    const bar = makeControls(figure);
    slider(bar, 'heater on for', { min: 0.5, max: 16, step: 0.5, value: duration,
      format: v => v + ' µs' }, v => { duration = v; draw(); });
    legend(bar, [[E_COLOR, '1 µs time constant'], [B_COLOR, '5 µs time constant']]);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const { X, Y, curve } = ringAxes(view, 50, h - 48, 10, 0, 20, 'temperature rise (°C)');
      ctx.fillStyle = GLASS;
      ctx.fillRect(X(0), Y(10), X(duration) - X(0), Y(0) - Y(10));
      for (const [tau, color] of [[1, E_COLOR], [5, B_COLOR]]) {
        const rise = t => 10 * (1 - Math.exp(-Math.min(t, duration) / tau)) *
          Math.exp(-Math.max(0, t - duration) / tau);
        curve(rise, color);
        dot(ctx, X(duration), Y(rise(duration)), 4, color);
        text(ctx, rise(duration).toFixed(2) + '°', w - 22, tau === 1 ? 17 : 34, { align: 'right', color });
      }
      tickLabels(view, X, [0, 5, 10, 15, 20], 'time (µs)');
    }
  }

  function equilibria(figure, rows) {
    let setting = 35000;
    const view = makeCanvas(figure, { aspect: 0.59, minHeight: 315, maxHeight: 415 }, draw);
    const bar = makeControls(figure);
    slider(bar, 'heater setting', { min: 32000, max: 37500, step: 10, value: setting, format: String },
      v => { setting = v; draw(); });
    legend(bar, [[B_COLOR, 'stable'], [E_COLOR, 'unstable']]);

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const X = v => 42 + (w - 66) * (v - 31500) / 6500;
      const Y = v => h - 48 - (h - 116) * (v - 105) / 35;
      text(ctx, 'temperature (°C)', 42, 18, { color: INK });
      for (const t of [105, 115, 125, 135, 140]) {
        ctx.strokeStyle = FAINT;
        ctx.lineWidth = 1;
        line(ctx, X(31500), Y(t), X(38000), Y(t));
        text(ctx, String(t), 34, Y(t) + 4, { align: 'right' });
      }
      tickLabels(view, X, [32000, 34000, 36000, 38000], 'heater setting');
      ctx.strokeStyle = MUTED;
      line(ctx, X(setting), Y(105), X(setting), Y(140));
      // Data is ordered by temperature. Sorting by heater setting would erase the folds.
      let start = 0;
      const hits = [];
      for (let i = 1; i < rows.length; i++) {
        const [x, t, stable] = rows[i - 1], [nextX, nextT, nextStable] = rows[i];
        const color = stable ? B_COLOR : E_COLOR;
        if (nextStable !== stable || i === rows.length - 1) {
          ctx.setLineDash(stable ? [] : [3, 4]);
          sampleLine(ctx, i - start + 1, j => X(rows[start + j][0]), j => Y(rows[start + j][1]), color, 2.4);
          start = i;
        }
        if ((x <= setting) !== (nextX <= setting)) {
          hits.push([t + (nextT - t) * (setting - x) / (nextX - x), color]);
        }
      }
      ctx.setLineDash([]);
      hits.forEach(([t, color], i) => {
        dot(ctx, X(setting), Y(t), 4.5, color);
        text(ctx, t.toFixed(1) + '°', w / 2 + (i - (hits.length - 1) / 2) * 71, 43,
          { align: 'center', color });
      });
    }
  }

  function bitPatterns(figure, samples) {
    let bits = '00001111';
    const view = makeCanvas(figure, { aspect: 0.62, minHeight: 365, maxHeight: 440 }, draw);
    const bar = makeControls(figure);
    segmented(bar, [['01010101', '01010101'], ['00001111', '00001111']], bits, v => { bits = v; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const run = samples[bits], mid = (h - 40) / 2;
      const panels = [
        [run.v, [0.4, 1.7], 2, 'junction voltage (V)', E_COLOR],
        [run.through.map(v => v * 1000), run.static.map(v => v * 1000), 400, 'through power (µW)', B_COLOR],
      ];
      panels.forEach(([data, levels, limit, label, color], panel) => {
        const top = mid * panel + 48, bottom = mid * (panel + 1) - 8;
        const { X, Y } = ringAxes(view, top, bottom, limit, 0, 160, label);
        for (let i = 0; i < bits.length; i++) {
          if (!panel) text(ctx, bits[i], X(i * 20 + 10), 14, { color: INK, align: 'center' });
          if (bits[i] === '1') {
            ctx.fillStyle = GLASS;
            ctx.fillRect(X(i * 20), top, X(20) - X(0), bottom - top);
          }
          ctx.strokeStyle = FAINT;
          ctx.lineWidth = 1;
          line(ctx, X(i * 20), top, X(i * 20), bottom);
          ctx.strokeStyle = MUTED;
          ctx.setLineDash([2, 3]);
          const y = Y(levels[bits[i]]);
          line(ctx, X(i * 20), y, X(i * 20 + 20), y);
          ctx.setLineDash([]);
        }
        sampleLine(ctx, data.length + 1, i => X(160 * i / data.length), i => Y(data[i % data.length]), color);
        if (panel) tickLabels(view, X, [0, 40, 80, 120, 160], 'time (ps)');
      });
    }
  }

  function ringEye(figure, samples) {
    const trace = samples.PRBS.flat().map(p => p * 1000);
    // Reuse one reproducible noise sample per instant when changing the scale.
    let seed = 792;
    function uniform() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return (seed + 0.5) / 4294967296;
    }
    const noise = trace.map(() => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform()));
    let rms = 6, phase = 24;
    const view = makeCanvas(figure, { aspect: 0.54, minHeight: 290, maxHeight: 390 }, draw);
    const bar = makeControls(figure);
    slider(bar, 'noise', { min: 0, max: 45, step: 1, value: rms,
      format: v => v + ' µW rms' }, v => { rms = v; draw(); });
    slider(bar, 'sample at', { min: 0, max: 40, step: 0.5, value: phase,
      format: v => v + ' ps' }, v => { phase = v; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const { X, Y } = ringAxes(view, 42, h - 48, 500, 0, 40, 'through power (µW)');
      ctx.save();
      ctx.beginPath();
      ctx.rect(X(0), Y(500), X(40) - X(0), Y(0) - Y(500));
      ctx.clip();
      for (let start = -16; start < trace.length - 16; start += 32) {
        sampleLine(ctx, 65, i => X(i * 40 / 64), i => {
          const j = (start + i + trace.length) % trace.length;
          return Y(trace[j] + noise[j] * rms);
        }, 'rgba(46,111,216,0.17)', 1.1);
      }
      ctx.restore();
      ctx.strokeStyle = E_COLOR;
      ctx.lineWidth = 1.5;
      line(ctx, X(phase), Y(500), X(phase), Y(0));
      tickLabels(view, X, [0, 10, 20, 30, 40], 'time (ps)');
    }
  }

  function sampledBanks(figure, rows) {
    let chip = 8;
    const view = makeCanvas(figure, { aspect: 0.54, minHeight: 280, maxHeight: 400 }, draw);
    slider(makeControls(figure), 'chip', { min: 1, max: 8, step: 1, value: chip, format: String },
      v => { chip = v; draw(); });

    function draw() {
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const { X, Y } = ringAxes(view, 43, h - 48, 35, 0, 12, 'modulation / input (%)');
      ctx.fillStyle = GLASS;
      ctx.fillRect(X(6), Y(35), X(8) - X(6), Y(0) - Y(35));
      text(ctx, 'off', X(7), Y(32), { align: 'center', color: B_COLOR });
      function series(column, color, width) {
        // Each sample represents the 100 µs window ending at its timestamp.
        sampleLine(ctx, 2 * rows.length, i => X(rows[i >> 1][0] - (i % 2 ? 0 : 0.1)),
          i => Y(rows[i >> 1][column] * 100), color, width);
      }
      for (let i = 1; i <= 8; i++) if (i !== chip) series(i, 'rgba(17,17,17,0.26)', 1.35);
      series(chip, E_COLOR, 2.2);
      tickLabels(view, X, [0, 2, 4, 6, 8, 10, 12], 'time (ms)');
    }
  }

  const builders = {
    'evanescent-field': evanescentField,
    'coupler-gap': couplerGap,
    'thermal-memory': thermalMemory,
    'ring-equilibria': figure => recordedFigure(figure, equilibria),
    'bit-patterns': figure => recordedFigure(figure, bitPatterns),
    'ring-eye': figure => recordedFigure(figure, ringEye),
    'sampled-banks': figure => recordedFigure(figure, sampledBanks),
    'ring-laps': ringLaps,
    'ring-power': ringPower,
    'ring-bits': ringBits,
    'ring-bank': ringBank,
    'ring-orders': ringOrders,
    'heater-run': heaterRun,
    'charge-disturbance': chargeDisturbance,
    'wave-anatomy': waveAnatomy,
    'snell-wavefronts': snellWavefronts,
    snell,
    prism,
    spectrum,
    modulation,
    'add-frequencies': addFrequencies,
    pulse,
    'dispersion-curve': dispersionCurve,
    'bit-spreading': bitSpreading,
  };
  document.querySelectorAll('figure.viz[data-viz]').forEach(figure => {
    const build = builders[figure.dataset.viz];
    if (build) build(figure);
  });

  window.PhotonicsViz = { el, makeControls, segmented, legend, animate, renderRich, colors: { INK, MUTED, FAINT, E_COLOR, B_COLOR } };
  window.dispatchEvent(new Event('photonics-viz-ready'));
})();
