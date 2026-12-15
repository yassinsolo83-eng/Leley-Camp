/* Leley Camp | Winter crossing: Santa's sleigh.
   Loaded by components/SeasonSleigh.tsx (1 December to 6 January only).
   Optional manual trigger:
   window.dispatchEvent(new Event('meridian:opened'))
*/

(() => {
  'use strict';

  const key = 'leley:winter-crossing:v1';
  const demo = document.currentScript?.hasAttribute('data-preview');

  // Fixed to the bottom of the screen, wherever the visitor has scrolled to.
  const bottom = true;

  // Preview mode (data-repeat): play again every N seconds while the tab is visible.
  const repeat = Number(document.currentScript?.getAttribute('data-repeat')) || 0;
  let again;

  if (!demo && (
    window[key] ||
    !/^\/(?:en|ar)\/?$/.test(location.pathname)
  )) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  let played = false;
  let observer, timeout, frame, canvas;
  let ctx, W, H, Y, maxWidth;

  function disarm() {
    observer?.disconnect();
    clearTimeout(timeout);
    window.removeEventListener('meridian:opened', launch);
  }

  function stop() {
    cancelAnimationFrame(frame);
    canvas?.remove();

    window.removeEventListener('resize', resize);
    window.removeEventListener('pagehide', stop);

    reduce.removeEventListener('change', stop);
  }

  function resize() {
    const card = document.querySelector('.dh-card');
    const box = card?.getBoundingClientRect();

    W = document.documentElement.clientWidth;

    const limit = document
      .querySelector('.dh-text .eyebrow')
      ?.getBoundingClientRect().top;

    const top = box?.top ?? innerHeight * 0.2;

    maxWidth = Math.min(
      670,
      W * (W < 700 ? 0.88 : 0.54),
      innerHeight * 1.1
    );

    const margin = maxWidth * 0.14;

    Y = Math.max(
      margin,
      Math.min(
        top + margin + 4,
        (limit || innerHeight * 0.46) - margin - 9
      )
    );

    // Stacked layout (phones and small tablets): the picture sits below the text, so the
    // sleigh crosses the picture instead and never covers the menu, the headline or the buttons.
    const pic = document
      .querySelector('.dh-card > img')
      ?.getBoundingClientRect();

    if (W <= 760 && pic && pic.height > 0) {
      Y = Math.min(
        pic.top + margin * 1.25,
        innerHeight - maxWidth * 0.07
      );
    }

    if (bottom) {
      Y = innerHeight - maxWidth * 0.09 - 12;
    }

    H = Math.ceil(
      Math.min(innerHeight, Y + margin + 44)
    );

    const ratio = Math.min(2, devicePixelRatio || 1);

    canvas.width = Math.ceil(W * ratio);
    canvas.height = Math.ceil(H * ratio);
    canvas.style.height = H + 'px';

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function schedule() {
    if (!repeat) return;

    clearTimeout(again);

    again = setTimeout(() => {
      if (!document.hidden) return launch();

      document.addEventListener(
        'visibilitychange',
        () => { if (!document.hidden) launch(); },
        { once: true }
      );
    }, repeat * 1000);
  }

  function launch() {
    if (played && !demo) return;

    disarm();
    stop();
    clearTimeout(again);

    if (
      reduce.matches ||
      false ||
      document.hidden ||
      (!bottom && scrollY > 90)
    ) return schedule();

    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');

    if (!ctx) return;

    canvas.setAttribute('aria-hidden', 'true');

    canvas.style.cssText = `
      position: ${bottom ? 'fixed' : 'absolute'};
      top: 0;
      left: 0;
      width: 100%;
      pointer-events: none;
      z-index: 90;
      background: transparent;
    `;

    document.body.append(canvas);

    resize();

    window.addEventListener('resize', resize);
    window.addEventListener('pagehide', stop);

    reduce.addEventListener('change', stop);

    played = true;

    if (!demo) {
      window[key] = true;

      try {
        sessionStorage.setItem(key, '1');
      } catch {}
    }

    let start;

    function tick(now) {
      start ??= now;

      const t = (now - start) / 4000;

      if (t >= 1 || document.hidden) {
        stop();
        return schedule();
      }

      draw(t);

      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
  }

  // Brand color palette

  const cream = '#FFFDF9';
  const shade = '#DCCDB4';
  const gold = '#1F8F98';
  const light = '#BFE6E8';
  const ink = '#22313A';
  const red = '#9B2C2C';
  const wine = '#7E2222';
  const deep = '#4E1414';

  const { sin, cos, PI } = Math;

  const paths = new Map();

  // Drawing helpers

  function path(d, fill, stroke, width = 1.6) {
    let p = paths.get(d);

    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }

    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(p);
    }
  }

  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * PI);
    ctx.fill();
  }

  function at(x, y, a = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
  }

  function back() {
    ctx.restore();
  }

  // Animated reindeer legs

  function leg(x, y, phase, front, far) {
    const coat = far ? shade : cream;

    const swing = sin(phase);
    const fold = (1 + cos(phase)) * 0.5;

    at(
      x,
      y,
      (front ? -0.27 : 0.43) + 0.9 * swing
    );

    path(
      'M-6 -4 Q-10 9 -2 24 L3 24 Q7 7 8 -4Z',
      coat,
      ink,
      1.4
    );

    at(
      0,
      22,
      front ? 1.32 * fold : -0.96 * fold
    );

    path(
      'M-3 -2 Q-5 3 -2 12 L-2 25 L2 25 L3 0',
      coat,
      ink,
      1.4
    );

    path(
      'M-2 23L3 23L7 29Q6 31 -3 30Z',
      ink
    );

    back();
    back();
  }

  // Reindeer illustration

  function deer(p) {
    const a = p + PI;

    leg(-26, 4, a, false, true);
    leg(23, 3, a + 1.8, true, true);

    // Tail

    path(
      'M-31 0Q-55 -6 -51 -20Q-38 -18 -27 -9',
      cream,
      ink
    );

    // Body

    path(
      'M-35 6C-48 -17 -22 -23 -6 -19Q20 -12 28 -24L44 -50L55 -41Q45 6 31 13C14 25 -4 5 -18 14Q-32 19 -35 6Z',
      cream,
      ink,
      2
    );

    // Body shadow

    path(
      'M-28 8Q-3 1 17 10Q36 18 46 -23Q42 19 24 17Q-10 7 -28 14Z',
      shade
    );

    leg(-25, 3, p, false, false);
    leg(23, 5, p + 1.8, true, false);

    // Head movement

    at(44, -41, 0.055 * sin(p));

    // Antlers

    path(
      'M6 -7C-8 -18 -28 -18 -31 -46M-23 -26Q-32 -26 -39 -35M-18 -22Q-20 -36 -14 -41M-7 -16Q-10 -32 -3 -38M4 -10Q14 -23 10 -32M11 -21L22 -30',
      null,
      ink,
      4.5
    );

    path(
      'M6 -7C-8 -18 -28 -18 -31 -46M-23 -26Q-32 -26 -39 -35M-18 -22Q-20 -36 -14 -41M-7 -16Q-10 -32 -3 -38M4 -10Q14 -23 10 -32M11 -21L22 -30',
      null,
      gold,
      2.8
    );

    // Face

    path(
      'M-2 -5Q-18 -22 -24 -14Q-16 1 -5 1M-6 3Q-3 -19 15 -12L33 1Q36 10 24 11L11 9Q7 17 -3 14',
      cream,
      ink,
      1.9
    );

    // Eye and nose

    dot(13, -3, 2.4, deep);
    dot(32, 2, 3.8, wine);

    back();

    // Collar

    path(
      'M32 -30Q39 -20 51 -20L49 -13Q38 -13 29 -23Z',
      red,
      wine
    );

    // Golden bell

    dot(48, -12, 4.5, gold);
    dot(49, -13, 1.9, light);

    // Harness

    path(
      'M-12 -18Q-17 -3 -12 10',
      null,
      gold,
      3
    );

    for (let i = 0; i < 3; i++) {
      dot(
        -26 + i * 6,
        -10 + (i % 2) * 4,
        1.8,
        gold
      );
    }
  }

  // Santa Claus and sleigh

  function santa(p) {

    // Sleigh runners

    path(
      'M-76 28L-89 49M24 27L39 49M-122 46Q-100 54 -66 51H79Q117 50 114 27Q111 14 100 23Q94 31 105 31',
      null,
      ink,
      7
    );

    path(
      'M-76 28L-89 49M24 27L39 49M-122 46Q-100 54 -66 51H79Q117 50 114 27Q111 14 100 23Q94 31 105 31',
      null,
      gold,
      4.8
    );

    // Santa's gift sack

    path(
      'M-110 1Q-143 -42 -92 -61L-103 -78L-82 -74L-72 -84L-62 -65Q-25 -63 -21 -15L-40 8Z',
      wine,
      deep,
      2
    );

    path(
      'M-96 -57L-63 -65M-79 -60Q-121 -41 -108 -17',
      null,
      gold,
      4
    );

    // Gift box

    at(-52, -38, -0.2);

    path(
      'M-21 16V-24H21V16Z',
      gold,
      ink
    );

    path(
      'M0 -24V16M-21 -14H21',
      null,
      light,
      6
    );

    back();

    // Santa's body

    path(
      'M-35 6Q-46 -45 -1 -48Q33 -44 45 5Z',
      red,
      deep,
      2
    );

    // Santa's head

    at(0, -58, 0.06 * sin(p));

    path(
      'M-21 -3Q-16 -36 13 -23Q25 -19 22 -7L29 -1L19 10H-12Z',
      '#edb48c',
      ink
    );

    // White beard

    path(
      'M-17 -4Q-12 10 6 1Q15 -7 25 3Q42 14 49 4Q43 28 11 34Q-23 31 -27 4Z',
      cream,
      ink
    );

    // Christmas hat

    path(
      'M-19 -13Q-57 -12 -76 -34Q-47 -27 -30 -44Q-1 -61 23 -18Z',
      red,
      wine,
      2
    );

    dot(-76, -34, 9, cream);

    path(
      'M-26 -14Q-9 -28 22 -18',
      null,
      cream,
      12
    );

    // Eye and nose

    dot(14, -10, 2.3, deep);
    dot(25, -2, 4, '#cc7060');

    back();

    // Santa's arm

    path(
      'M-10 -23Q11 -5 45 -23',
      null,
      wine,
      19
    );

    path(
      'M32 -27L38 -12',
      null,
      cream,
      9
    );

    dot(48, -24, 8, deep);

    // Sleigh body

    path(
      'M-125 -23Q-84 6 4 2Q67 1 83 -19Q103 -38 110 -15Q112 -8 101 -9Q93 -19 87 4Q80 38 41 38H-68Q-105 34 -125 -23Z',
      wine,
      deep,
      2.5
    );

    // Gold trim

    path(
      'M-123 -22Q-82 6 4 2Q67 1 83 -19Q103 -38 110 -15Q112 -8 101 -9M-90 30Q-67 40 45 36Q77 35 84 7',
      null,
      gold,
      5
    );

    // Decorative golden star

    path(
      'M-79 11Q-58 24 -31 20M3 20Q44 22 65 9M-14 9L-11 17L-2 20L-11 23L-14 31L-17 23L-26 20L-17 17Z',
      null,
      light,
      2
    );
  }

  // Cinematic movement and perspective

  function position(t) {
    const u = Math.max(
      0,
      Math.min(1, t / 0.94)
    );

    const near = sin(PI * u) ** 2;

    const scale =
      maxWidth * (0.19 + 0.81 * near) / 840;

    return [
      W * (
        1.24 * u -
        0.12 -
        0.046 * sin(2 * PI * u)
      ),

      Y - (1 - near) * maxWidth * 0.106,

      scale
    ];
  }

  // Animation rendering

  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const [x, y, k] = position(t);

    const p = t * PI * 14;

    // Golden magical trail

    const tail = u => {
      const [a, b, s] = position(u);

      return [
        a - 402 * s,
        b + 25 * s
      ];
    };

    for (let i = 1; i <= 40; i++) {
      const u = t - i * 0.0046;

      if (u < 0) break;

      const [a, b] = tail(u);

      ctx.globalAlpha =
        (1 - i / 41) *
        Math.min(1, (1 - t) * 13);

      ctx.lineWidth = 1.8 * (1 - i / 45);
      ctx.strokeStyle = gold;

      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(...tail(u + 0.005));
      ctx.stroke();

      // Sparkling particles

      if (i % 3 === 0) {
        at(
          a,
          b + sin(i * 11 + p * 0.26) * i * 0.48,
          p * 0.2
        );

        const r =
          (2 + sin(i * 64 + p)) *
          (W < 600 ? 0.72 : 1);

        ctx.scale(r, r);

        path(
          'M0 -2L.4 -.4L1.4 0L.4 .4L0 2L-.4 .4L-1.4 0L-.4 -.4Z',
          light,
          gold,
          0.32
        );

        back();
      }
    }

    // Smooth entrance and exit

    ctx.globalAlpha = Math.min(
      1,
      t * 14,
      Math.max(0, (0.94 - t) * 16)
    );

    at(
      x,
      y,
      0.077 * sin(2 * PI * t / 0.94)
    );

    ctx.scale(k, k);

    // Sleigh floating movement

    const rise = 5 * sin(p - 0.7);

    at(
      -294,
      rise,
      0.026 * sin(p - 0.7)
    );

    santa(p);

    back();

    // Reins and four running reindeer

    let prev = [-246, rise - 24];

    for (let i = 0; i < 4; i++) {
      const q = p - i * 0.87;

      const dx = -113 + 148 * i;
      const dy = -i * 5 + 8 * sin(q);

      ctx.beginPath();

      ctx.moveTo(...prev);

      ctx.quadraticCurveTo(
        (prev[0] + dx + 36) / 2,
        dy + 26,
        dx + 36,
        dy - 20
      );

      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.strokeStyle = light;
      ctx.lineWidth = 2;
      ctx.stroke();

      at(dx, dy, 0.068 * cos(q));

      deer(q);

      back();

      prev = [dx + 38, dy - 18];
    }

    back();

    ctx.globalAlpha = 1;
  }

  // Accessibility

  if (reduce.matches && !demo) return;

  // Play once per browser session

  if (!demo) {
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
  }

  // Home page: wait for the rug intro to lift away. Other pages: start soon after load.

  const home = /^\/(?:en|ar)\/?$/.test(location.pathname);

  function init() {
    window.addEventListener('meridian:opened', launch);

    const intro = home
      ? document.querySelector('.leley-intro')
      : null;

    const lift = intro
      ?.getAnimations?.()
      .find(a => a.animationName === 'li-lift');

    if (!lift || lift.playState === 'finished') {
      timeout = setTimeout(launch, 700);
      return;
    }

    lift.finished.then(launch).catch(() => {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      init,
      { once: true }
    );
  } else {
    init();
  }
})();
