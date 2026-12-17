// ==================== EVENT LISTENERS ====================

document.addEventListener('DOMContentLoaded', () => {
  // Update year in footer
  const yearElement = document.getElementById('year');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
  
  // ==================== BACKGROUND ====================
  // Outer space: nebulae, the Milky Way and stars, drifting past as the page
  // scrolls, with each section reaching a region of different colours.
  const scene = document.querySelector('.scene');
  if (scene) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const mix = (a, b, t) => a + (b - a) * t;

    // One look per section: sky top, sky bottom, the two glows (red, green,
    // blue, opacity) and where the glows sit on screen (x %, y %).
    const looks = [
      { id: 'aboutMe',  top: [4, 6, 14], bottom: [8, 11, 24], a: [90, 105, 150, 0.14], b: [150, 120, 100, 0.08], pa: [45, 20], pb: [55, 75],
        gas1: [0.3, 0.36, 0.56], gas2: [0.3, 0.36, 0.56], gas3: [0.7, 0.52, 0.4], glow: 1.0 },
      { id: 'projects', top: [4, 6, 14], bottom: [8, 11, 24], a: [90, 105, 150, 0.14], b: [150, 120, 100, 0.08], pa: [60, 25], pb: [40, 80],
        gas1: [0.3, 0.36, 0.56], gas2: [0.3, 0.36, 0.56], gas3: [0.7, 0.52, 0.4], glow: 1.0 },
      { id: 'trips',    top: [4, 6, 14], bottom: [8, 11, 24], a: [90, 105, 150, 0.14], b: [150, 120, 100, 0.08], pa: [40, 30], pb: [60, 70],
        gas1: [0.3, 0.36, 0.56], gas2: [0.3, 0.36, 0.56], gas3: [0.7, 0.52, 0.4], glow: 1.0 },
      { sel: '.site-footer', top: [4, 6, 14], bottom: [14, 11, 14], a: [150, 110, 80, 0.10], b: [90, 105, 150, 0.08], pa: [50, 95], pb: [50, 20],
        gas1: [0.3, 0.36, 0.56], gas2: [0.3, 0.36, 0.56], gas3: [0.7, 0.52, 0.4], glow: 0.9 }
    ];
    // Where each section's middle is on the page, refreshed on resize/load
    let marks = [];
    function measure() {
      marks = looks.map((l) => {
        const el = l.id ? document.getElementById(l.id) : document.querySelector(l.sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return window.scrollY + r.top + r.height / 2;
      });
    }
    // 0 at the first section's middle, 1 at the second's, and so on
    function sectionPosition() {
      const y = window.scrollY + window.innerHeight / 2;
      for (let i = 0; i < marks.length - 1; i++) {
        if (marks[i] == null || marks[i + 1] == null) continue;
        if (y <= marks[i + 1]) return i + clamp((y - marks[i]) / (marks[i + 1] - marks[i]), 0, 1);
      }
      return marks.length - 1;
    }
    const rgb = (c) => `rgb(${c.map(Math.round).join(', ')})`;
    const rgba = (c) => `rgba(${c.slice(0, 3).map(Math.round).join(', ')}, ${c[3].toFixed(3)})`;
    function paint(pos) {
      const i = Math.min(Math.floor(pos), looks.length - 2);
      const t = pos - i;
      const s = t * t * (3 - 2 * t); // ease between sections
      const L0 = looks[i], L1 = looks[i + 1];
      const lerp = (a, b) => a.map((v, k) => mix(v, b[k], s));
      const st = scene.style;
      st.setProperty('--sky-top', rgb(lerp(L0.top, L1.top)));
      st.setProperty('--sky-bottom', rgb(lerp(L0.bottom, L1.bottom)));
      st.setProperty('--glow-a', rgba(lerp(L0.a, L1.a)));
      st.setProperty('--glow-b', rgba(lerp(L0.b, L1.b)));
      const pa = lerp(L0.pa, L1.pa), pb = lerp(L0.pb, L1.pb);
      st.setProperty('--glow-a-x', pa[0].toFixed(1) + '%'); st.setProperty('--glow-a-y', pa[1].toFixed(1) + '%');
      st.setProperty('--glow-b-x', pb[0].toFixed(1) + '%'); st.setProperty('--glow-b-y', pb[1].toFixed(1) + '%');
      currentLook = { gas1: lerp(L0.gas1, L1.gas1), gas2: lerp(L0.gas2, L1.gas2), gas3: lerp(L0.gas3, L1.gas3), glow: mix(L0.glow, L1.glow, s) };
    }

    // ---------- Outer space ----------
    // A deep-space view like a telescope photo: glowing nebulae with dark
    // dust lanes, the faint band of the Milky Way, and stars in their real
    // colours (blue-white, white, yellow, orange), a few of them bright with
    // starburst spikes. Scrolling drifts slowly through it: the far nebulae
    // barely move, nearer stars pass faster. Each section reaches a region
    // with its own nebula colours. It only redraws while the page moves.
    const canvas = scene.querySelector('.scene-particles');

    function makeSpace() {
      const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
        || canvas.getContext('experimental-webgl', { alpha: false });
      if (!gl) return null;
      const small = Math.min(window.innerWidth, window.innerHeight) < 600;
      const vert = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
      const frag = `
        precision highp float;
        uniform vec2 uRes;
        uniform float uScroll;   // pixels scrolled, eased
        uniform vec3 uGas1;      // the section's nebula colours
        uniform vec3 uGas2;
        uniform vec3 uGas3;
        uniform float uGlow;     // how bright the nebula is in this section

        float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < ${small ? 4 : 5}; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
          return v;
        }

        // one layer of stars; depth 0 is far away, 1 is close
        vec3 stars(vec2 p, float scale, float chance, float depth, float boost) {
          vec2 q = p * scale;
          vec2 cell = floor(q), f = fract(q);
          float h = hash(cell);
          if (h > chance * boost) return vec3(0.0);
          vec2 pos = 0.15 + 0.7 * vec2(hash(cell + 3.1), hash(cell + 7.7));
          vec2 d = f - pos;
          float cellPx = uRes.y / scale;
          float r = length(d) * cellPx;                     // distance in pixels
          float size = mix(0.5, 1.3, hash(cell + 9.4)) * mix(0.7, 1.3, depth);
          float core = exp(-r * r / (size * size));
          // temperature: blue-white, white, pale yellow, orange
          float t = hash(cell + 5.5);
          vec3 c = t < 0.2 ? vec3(0.72, 0.82, 1.0) : t < 0.6 ? vec3(1.0) : t < 0.85 ? vec3(1.0, 0.93, 0.78) : vec3(1.0, 0.76, 0.55);
          float bright = mix(0.35, 1.0, pow(hash(cell + 2.7), 3.0)) * mix(0.55, 1.0, depth);
          return c * core * bright;
        }

        // a few brighter stars with a soft round glow (no spikes, like a photo)
        vec3 glowStars(vec2 p, float scale) {
          vec2 q = p * scale;
          vec2 cell = floor(q), f = fract(q);
          if (hash(cell + 21.0) > 0.35) return vec3(0.0);
          vec2 pos = 0.3 + 0.4 * vec2(hash(cell + 4.4), hash(cell + 8.8));
          float px = uRes.y / 900.0;                         // keep sizes steady across screens
          float r = length((f - pos) * uRes.y / scale) / px;
          float t = hash(cell + 6.6);
          vec3 c = t < 0.45 ? vec3(0.78, 0.87, 1.0) : t < 0.8 ? vec3(1.0, 0.98, 0.95) : vec3(1.0, 0.86, 0.68);
          float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
          return c * (exp(-r * r / 2.4) + exp(-r / 4.0) * 0.12 * smoothstep(0.0, 0.15, edge)) * mix(0.45, 0.9, hash(cell + 1.9));
        }

        void main() {
          vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
          float s = uScroll / uRes.y;

          // ---- the Milky Way: a long band that winds down the page as you scroll
          vec2 mp = p + vec2(0.0, -s * 0.32);
          vec2 rp = mat2(0.94, 0.34, -0.34, 0.94) * mp;   // tilt the band ~20 degrees
          float Y = rp.y;
          float centre = 0.20 * sin(Y * 0.55 + 0.6) + 0.07 * sin(Y * 1.45 + 2.0) + 0.12 * (uRes.x / uRes.y - 1.0);
          float wobble = fbm(mp * 2.2 + 3.0);
          float across = rp.x - centre + 0.10 * (wobble - 0.5);
          float width = 0.17 + 0.06 * sin(Y * 0.8 + 1.3);
          float halo = exp(-across * across / (width * width));          // wide faint glow
          float core = exp(-across * across / (width * width * 0.22));   // brighter centre line
          // star clouds: the band is lumpy, brighter in patches
          float clouds = fbm(mp * 5.5 + vec2(0.0, 7.0));
          float along = 0.55 + 0.75 * smoothstep(0.3, 0.75, fbm(vec2(Y * 0.9, 4.0)));
          // dark dust rifts that cut through the middle of the band
          float ridge = 1.0 - abs(fbm(mp * vec2(3.0, 1.6) + vec2(wobble * 1.5, 9.0)) * 2.0 - 1.0);
          float breaks = smoothstep(0.38, 0.62, fbm(mp * 2.6 + vec2(11.0, 2.0)));
          float rift = smoothstep(0.66, 0.98, ridge) * smoothstep(0.1, 0.7, core) * breaks;
          vec3 cool = vec3(0.30, 0.36, 0.56);
          vec3 warm = vec3(0.70, 0.52, 0.40);
          vec3 band = cool * halo * 0.10 + mix(cool, warm, core * 0.85) * core * (0.10 + 0.22 * smoothstep(0.35, 0.8, clouds));
          // pale blue star clouds scattered along the band
          band += vec3(0.32, 0.40, 0.62) * halo * smoothstep(0.55, 0.85, fbm(mp * 8.0 + 21.0)) * 0.12;
          vec3 col = band * along * uGlow * 1.3 * (1.0 - 0.68 * rift);

          // ---- deep navy night behind it all
          col += vec3(0.008, 0.011, 0.024);

          // ---- stars: dense, tiny and slightly blue, far denser inside the band
          float dense = halo * (1.0 - 0.7 * rift);
          float boost = 1.0 + dense * 3.0;
          col += stars(p + vec2(0.0, -s * 0.30), 260.0, 0.10, 0.0, 1.0 + dense * 4.0) * 0.45 * (1.0 - 0.5 * rift);
          col += stars(p + vec2(0.0, -s * 0.34), 150.0, 0.16, 0.0, boost) * 0.6;
          col += stars(p + vec2(0.0, -s * 0.44), 85.0, 0.16, 0.35, boost) * 1.15;
          col += stars(p + vec2(0.0, -s * 0.58), 45.0, 0.10, 0.7, 1.0 + dense);
          col += stars(p + vec2(0.0, -s * 0.74), 24.0, 0.06, 1.0, 1.0);
          col += glowStars(p + vec2(0.0, -s * 0.9), 4.5);
          // unresolved starlight: a fine grain that makes the band glow like a photo
          float grain = hash(floor(gl_FragCoord.xy) + floor(mp * 40.0));
          col += vec3(0.75, 0.78, 0.9) * pow(grain, 18.0) * dense * 0.35;

          // ---- soft vignette, so the edges fall away into darkness
          float v = smoothstep(1.25, 0.35, length(p * vec2(0.9, 1.0)));
          col *= mix(0.55, 1.0, v);

          // gentle tone curve so bright stars don't clip harshly
          col = col / (1.0 + col * 0.6);
          gl_FragColor = vec4(pow(col, vec3(0.9)), 1.0);
        }`;
      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      let prog;
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      } catch (err) {
        console.info('Space shader unavailable; using simple particles.', err.message);
        return null;
      }
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const u = (name) => gl.getUniformLocation(prog, name);
      const uRes = u('uRes'), uScroll = u('uScroll'), uGas1 = u('uGas1'), uGas2 = u('uGas2'), uGas3 = u('uGas3'), uGlow = u('uGlow');
      return {
        animated: false, // a still photograph: only redraws when the page moves
        resize() {
          const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
          canvas.width = Math.round(window.innerWidth * dpr);
          canvas.height = Math.round(window.innerHeight * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.uniform2f(uRes, canvas.width, canvas.height);
        },
        draw(scroll, look) {
          const dpr = canvas.width / window.innerWidth;
          gl.uniform1f(uScroll, scroll * dpr);
          gl.uniform3fv(uGas1, look.gas1); gl.uniform3fv(uGas2, look.gas2); gl.uniform3fv(uGas3, look.gas3);
          gl.uniform1f(uGlow, look.glow);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      };
    }

    // Fallback when the browser can't run the shader: soft drifting dots
    function makeParticles() {
      const ctx = canvas.getContext('2d');
      let particles = [], width = 0, height = 0;
      return {
        animated: !reduceMotion,
        resize() {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          width = window.innerWidth; height = window.innerHeight;
          canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const count = Math.round(clamp((width * height) / 14000, 30, 110));
          particles = Array.from({ length: count }, () => {
            const depth = Math.random();
            return { x: Math.random() * width, y: Math.random() * height, r: 0.6 + depth * 1.4, alpha: 0.18 + depth * 0.45,
              rise: 0.04 + depth * 0.14, parallax: 0.04 + depth * 0.18, sway: Math.random() * Math.PI * 2, twinkle: 0.6 + Math.random() * 1.6 };
          });
        },
        draw(scroll, look, time) {
          ctx.clearRect(0, 0, width, height);
          for (const p of particles) {
            if (!reduceMotion) { p.y -= p.rise; if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; } }
            const x = p.x + (reduceMotion ? 0 : Math.sin(time / 4000 + p.sway) * 6);
            const y = (((p.y - scroll * p.parallax) % (height + 20)) + height + 20) % (height + 20) - 10;
            ctx.globalAlpha = p.alpha * (reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(time / 1000 * p.twinkle + p.sway));
            ctx.fillStyle = '#dbe6ff';
            ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      };
    }

    const space = makeSpace() || makeParticles();
    let currentLook = { gas1: looks[0].gas1, gas2: looks[0].gas2, gas3: looks[0].gas3, glow: looks[0].glow };

    // The view glides toward the scroll position instead of jumping, and
    // only redraws while something is changing
    let shown = 0, target = 0, scrollShown = window.scrollY, running = false;
    function frame(time) {
      target = sectionPosition();
      const scrollTarget = window.scrollY;
      const ease = reduceMotion ? 1 : 0.12;
      shown += (target - shown) * ease;
      scrollShown += (scrollTarget - scrollShown) * ease;
      const settled = Math.abs(target - shown) < 0.001 && Math.abs(scrollTarget - scrollShown) < 0.5;
      if (settled) { shown = target; scrollShown = scrollTarget; }
      paint(shown);
      space.draw(scrollShown, currentLook, time);
      if (!settled || space.animated) requestAnimationFrame(frame);
      else running = false;
    }
    function request() {
      if (!running) { running = true; requestAnimationFrame(frame); }
    }

    measure();
    space.resize();
    shown = target = sectionPosition();
    paint(shown);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', () => { measure(); space.resize(); request(); });
    window.addEventListener('load', () => { measure(); request(); }); // images change the page height
    request();
  }

  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (navbar) {
      if (window.scrollY > 100) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    }
  });
  
  // Trip slideshows
  document.querySelectorAll('.trip-slideshow').forEach(show => {
    const slides = Array.from(show.querySelectorAll('.slide'));
    const interval = +show.dataset.interval || 4000;
    let index = 0;
    
    setInterval(() => {
      slides[index].classList.remove('active');
      index = (index + 1) % slides.length;
      slides[index].classList.add('active');
    }, interval);
  });
  
  // Project galleries
  document.querySelectorAll('.project-gallery').forEach(gallery => {
    const slides = Array.from(gallery.querySelectorAll('.proj-slide'));
    let idx = 0;
    
    function go(n) {
      slides[idx].classList.remove('active');
      idx = (n + slides.length) % slides.length;
      slides[idx].classList.add('active');
    }
    
    const prevBtn = gallery.querySelector('.proj-prev');
    const nextBtn = gallery.querySelector('.proj-next');
    
    if (prevBtn) prevBtn.addEventListener('click', () => go(idx - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => go(idx + 1));
  });
  // ==================== DETAIL MODAL ====================
  const modal = document.getElementById('detailModal');
  const modalImg = modal.querySelector('.modal-image');
  const modalTitle = modal.querySelector('#modalTitle');
  const modalText = modal.querySelector('.modal-text');
  const modalThumbs = modal.querySelector('.modal-thumbs');
  const modalCounter = modal.querySelector('.modal-counter');
  const modalPrev = modal.querySelector('.modal-prev');
  const modalNext = modal.querySelector('.modal-next');
  const modalClose = modal.querySelector('.modal-close');
  const modalLinks = modal.querySelector('.modal-links');
  let photos = [];
  let photoIdx = 0;
  let lastFocused = null;

  function showPhoto(n) {
    photoIdx = (n + photos.length) % photos.length;
    modalImg.src = photos[photoIdx].src;
    modalImg.alt = photos[photoIdx].alt;
    modalCounter.textContent = `${photoIdx + 1} / ${photos.length}`;
    modalThumbs.querySelectorAll('.modal-thumb').forEach((thumb, i) => {
      thumb.classList.toggle('active', i === photoIdx);
    });
  }

  function openModal(card) {
    const slides = Array.from(card.querySelectorAll('.proj-slide, .slide'));
    photos = slides.map(img => ({ src: img.getAttribute('src'), alt: img.alt }));
    // Start on whichever photo the card is currently showing
    const startIdx = Math.max(0, slides.findIndex(s => s.classList.contains('active')));

    modalTitle.textContent = card.querySelector('h3').textContent;
    modalText.innerHTML = '';
    card.querySelectorAll('.project-info p, .trip-info p').forEach(p => {
      modalText.appendChild(p.cloneNode(true));
    });

    modalThumbs.innerHTML = '';
    photos.forEach((photo, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-thumb';
      btn.setAttribute('aria-label', `Show photo ${i + 1}`);
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = '';
      btn.appendChild(img);
      btn.addEventListener('click', () => showPhoto(i));
      modalThumbs.appendChild(btn);
    });

    const multiple = photos.length > 1;
    modalPrev.hidden = !multiple;
    modalNext.hidden = !multiple;
    modalThumbs.hidden = !multiple;
    modalCounter.hidden = !multiple;

    // Optional links: data-link (live site) and data-repo (code) on the card
    modalLinks.innerHTML = '';
    [['link', 'Visit live site', 'modal-link primary'], ['repo', 'View code on GitHub', 'modal-link']].forEach(([key, label, cls]) => {
      const url = card.dataset[key];
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = cls;
      a.innerHTML = `${label}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>`;
      modalLinks.appendChild(a);
    });
    modalLinks.hidden = modalLinks.children.length === 0;

    lastFocused = document.activeElement;
    showPhoto(startIdx);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modalClose.focus();
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocused) lastFocused.focus();
  }

  // Make each project/trip card open the modal
  document.querySelectorAll('.card-grid .glass-card').forEach(card => {
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `View details: ${card.querySelector('h3').textContent}`);
    card.addEventListener('click', () => openModal(card));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(card);
      }
    });
  });

  modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
  modalPrev.addEventListener('click', () => showPhoto(photoIdx - 1));
  modalNext.addEventListener('click', () => showPhoto(photoIdx + 1));

  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft' && photos.length > 1) showPhoto(photoIdx - 1);
    if (e.key === 'ArrowRight' && photos.length > 1) showPhoto(photoIdx + 1);
    // Keep Tab focus inside the modal
    if (e.key === 'Tab') {
      const focusable = Array.from(modal.querySelectorAll('button:not([hidden]), a[href]'))
        .filter(el => el.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
});