// ==================== EVENT LISTENERS ====================

document.addEventListener('DOMContentLoaded', () => {
  // Update year in footer
  const yearElement = document.getElementById('year');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
  
  // ==================== BACKGROUND ====================
  // A quiet, dim Milky Way night sky. It drifts as the page scrolls, and every page
  // starts at its own stretch of the sky so moving between pages feels like
  // travelling along it.
  const scene = document.querySelector('.scene');
  if (scene) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const look = { gas1: [0.3, 0.36, 0.56], gas2: [0.3, 0.36, 0.56], gas3: [0.7, 0.52, 0.4], glow: 1.0 };

    // ---------- Night sky ----------
    // A long, tilted band of the Milky Way with warm star clouds and dark
    // dust lanes, and thousands of stars that are far denser inside the band.
    // Nearer stars drift faster than far ones. It only redraws while the
    // page moves.
    const canvas = scene.querySelector('.scene-canvas');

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
          if (hash(cell + 21.0) > 0.2) return vec3(0.0);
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
          vec3 col = band * along * uGlow * 0.55 * (1.0 - 0.68 * rift);

          // ---- deep navy night behind it all
          col += vec3(0.007, 0.009, 0.02);

          // ---- stars: dense, tiny and slightly blue, far denser inside the band
          float dense = halo * (1.0 - 0.7 * rift);
          float boost = 1.0 + dense * 1.6;
          col += stars(p + vec2(0.0, -s * 0.30), 260.0, 0.06, 0.0, 1.0 + dense * 2.0) * 0.25 * (1.0 - 0.5 * rift);
          col += stars(p + vec2(0.0, -s * 0.34), 150.0, 0.09, 0.0, boost) * 0.38;
          col += stars(p + vec2(0.0, -s * 0.44), 85.0, 0.10, 0.35, boost) * 0.6;
          col += stars(p + vec2(0.0, -s * 0.58), 45.0, 0.06, 0.7, 1.0 + dense * 0.5) * 0.6;
          col += stars(p + vec2(0.0, -s * 0.74), 24.0, 0.035, 1.0, 1.0) * 0.6;
          col += glowStars(p + vec2(0.0, -s * 0.9), 4.5) * 0.45;
          // unresolved starlight: a fine grain that makes the band glow like a photo
          float grain = hash(floor(gl_FragCoord.xy) + floor(mp * 40.0));
          col += vec3(0.75, 0.78, 0.9) * pow(grain, 18.0) * dense * 0.12;

          // ---- soft vignette, so the edges fall away into darkness
          float v = smoothstep(1.25, 0.35, length(p * vec2(0.9, 1.0)));
          col *= mix(0.4, 1.0, v);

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

    // Where this page starts along the sky (in screen heights)
    const page = document.body.dataset.page;
    const itemIndex = (list) => Math.max(0, list.findIndex((x) => x.id === new URLSearchParams(location.search).get('id')));
    const skyStart = {
      home: 0,
      projects: 1.4,
      trips: 2.8,
      project: typeof PROJECTS !== 'undefined' ? 4.2 + itemIndex(PROJECTS) * 0.8 : 4.2,
      trip: typeof TRIPS !== 'undefined' ? 9 + itemIndex(TRIPS) * 0.8 : 9
    }[page] || 0;
    const offset = () => skyStart * window.innerHeight;

    // The view glides toward the scroll position instead of jumping, and
    // only redraws while something is changing
    let scrollShown = window.scrollY, running = false;
    function frame(time) {
      const scrollTarget = window.scrollY;
      scrollShown += (scrollTarget - scrollShown) * (reduceMotion ? 1 : 0.12);
      const settled = Math.abs(scrollTarget - scrollShown) < 0.5;
      if (settled) scrollShown = scrollTarget;
      space.draw(scrollShown + offset(), look, time);
      if (!settled || space.animated) requestAnimationFrame(frame);
      else running = false;
    }
    function request() {
      if (!running) { running = true; requestAnimationFrame(frame); }
    }

    space.resize();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', () => { space.resize(); request(); });
    request();
  }

  // Navbar: a little more solid once the page has scrolled
  const navbar = document.getElementById('navbar');
  const onScroll = () => navbar && navbar.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ==================== PAGES ====================
  // The Projects and Trips pages, and the page for each project and trip,
  // are filled in from data.js.
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>'
  };
  const chips = (tags, cls = '') => tags && tags.length
    ? `<ul class="chips ${cls}">${tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  const paras = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
  const currentId = new URLSearchParams(location.search).get('id');
  const page = document.body.dataset.page;
  const list = document.getElementById('list');
  const detail = document.getElementById('detail');

  // ---------- Projects page ----------
  if (page === 'projects' && list && typeof PROJECTS !== 'undefined') {
    list.innerHTML = PROJECTS.map((p) => `
      <a class="glass-card project-tile" href="project.html?id=${encodeURIComponent(p.id)}">
        <div class="tile-media">
          <img src="${esc(p.images[0].src)}" alt="${esc(p.images[0].alt)}" loading="lazy">
        </div>
        <div class="tile-body">
          <h2 class="tile-title">${esc(p.title)}</h2>
          <p>${esc(p.summary)}</p>
          ${chips(p.tags, 'chips-small')}
          <span class="tile-cta">View project ${icon.arrow}</span>
        </div>
      </a>`).join('');
  }

  // ---------- Trips page ----------
  if (page === 'trips' && list && typeof TRIPS !== 'undefined') {
    list.innerHTML = TRIPS.map((t) => `
      <a class="glass-card trip-tile" href="trip.html?id=${encodeURIComponent(t.id)}">
        <div class="tile-media">
          <img src="${esc(t.images[0].src)}" alt="${esc(t.images[0].alt)}" loading="lazy">
          <span class="tile-badge">${t.images.length} photos</span>
        </div>
        <div class="tile-body">
          <p class="tile-meta">${esc(t.date)} · ${esc(t.place)}</p>
          <h2 class="tile-title">${esc(t.title)}</h2>
          <p>${esc(t.summary)}</p>
          <span class="tile-cta">View trip ${icon.arrow}</span>
        </div>
      </a>`).join('');
  }

  // Previous / next links at the bottom of a project or trip page
  function pager(items, index, href, noun) {
    if (items.length < 2) return '';
    const prev = items[(index - 1 + items.length) % items.length];
    const next = items[(index + 1) % items.length];
    return `
      <nav class="pager" aria-label="More ${noun}s">
        <a class="glass-card pager-link" href="${href}?id=${encodeURIComponent(prev.id)}">
          <span class="pager-dir">${icon.back} Previous ${noun}</span>
          <span class="pager-title">${esc(prev.title)}</span>
        </a>
        <a class="glass-card pager-link pager-next" href="${href}?id=${encodeURIComponent(next.id)}">
          <span class="pager-dir">Next ${noun} ${icon.arrow}</span>
          <span class="pager-title">${esc(next.title)}</span>
        </a>
      </nav>`;
  }

  function notFound(noun, back) {
    document.title = `Not found · Diego Garcia`;
    detail.innerHTML = `
      <div class="glass-card not-found">
        <h1>That ${noun} wasn't found</h1>
        <p>The link may be old or mistyped.</p>
        <a class="btn btn-primary" href="${back}">See all ${noun}s ${icon.arrow}</a>
      </div>`;
  }

  // ---------- A project's own page ----------
  if (page === 'project' && detail && typeof PROJECTS !== 'undefined') {
    const index = PROJECTS.findIndex((p) => p.id === currentId);
    if (index < 0) notFound('project', 'projects.html');
    else {
      const p = PROJECTS[index];
      document.title = `${p.title} · Diego Garcia`;
      const links = [
        p.link && `<a class="btn btn-primary" href="${esc(p.link)}" target="_blank" rel="noopener">Visit live site ${icon.external}</a>`,
        p.repo && `<a class="btn btn-ghost" href="${esc(p.repo)}" target="_blank" rel="noopener">${icon.github} View code</a>`
      ].filter(Boolean).join('');
      detail.innerHTML = `
        <a class="back-link" href="projects.html">${icon.back} All projects</a>
        <header class="detail-head">
          <p class="eyebrow">Project</p>
          <h1>${esc(p.title)}</h1>
          <p class="lead">${esc(p.summary)}</p>
          ${links ? `<div class="button-row">${links}</div>` : ''}
        </header>
        <div class="viewer glass-card" data-viewer></div>
        <div class="detail-grid">
          <article class="glass-card prose">
            <h2>Overview</h2>
            ${paras(p.description)}
          </article>
          <aside class="glass-card detail-aside">
            ${p.tags && p.tags.length ? `<h3>Built with</h3>${chips(p.tags)}` : ''}
            <h3>Screenshots</h3>
            <p>${p.images.length} images. Click one to see it full screen.</p>
          </aside>
        </div>
        ${pager(PROJECTS, index, 'project.html', 'project')}`;
      makeViewer(detail.querySelector('[data-viewer]'), p.images);
    }
  }

  // ---------- A trip's own page ----------
  if (page === 'trip' && detail && typeof TRIPS !== 'undefined') {
    const index = TRIPS.findIndex((t) => t.id === currentId);
    if (index < 0) notFound('trip', 'trips.html');
    else {
      const t = TRIPS[index];
      document.title = `${t.title} · Diego Garcia`;
      detail.innerHTML = `
        <a class="back-link" href="trips.html">${icon.back} All trips</a>
        <header class="trip-hero">
          <img src="${esc(t.images[0].src)}" alt="${esc(t.images[0].alt)}">
          <div class="trip-hero-text">
            <p class="eyebrow">${esc(t.date)} · ${esc(t.place)}</p>
            <h1>${esc(t.title)}</h1>
          </div>
        </header>
        <article class="glass-card prose trip-story">
          <h2>The trip</h2>
          ${paras(t.story)}
        </article>
        <h2 class="photos-title">Photos</h2>
        <div class="photo-grid">
          ${t.images.map((img, i) => `
            <button type="button" class="photo" data-index="${i}" aria-label="Open photo ${i + 1} of ${t.images.length}">
              <img src="${esc(img.src)}" alt="${esc(img.alt)}" loading="lazy">
            </button>`).join('')}
        </div>
        ${pager(TRIPS, index, 'trip.html', 'trip')}`;
      detail.querySelectorAll('.photo').forEach((btn) => {
        btn.addEventListener('click', () => lightbox.open(t.images, +btn.dataset.index, btn));
      });
    }
  }

  // ---------- Photo viewer on a project page ----------
  // A large screenshot with arrows and thumbnails; clicking it opens it full
  // screen.
  function makeViewer(root, images) {
    const many = images.length > 1;
    root.innerHTML = `
      <div class="viewer-stage">
        <button type="button" class="viewer-open" aria-label="View full screen">
          <img class="viewer-img" src="" alt="">
        </button>
        ${many ? `<button type="button" class="round-btn viewer-prev" aria-label="Previous image">${icon.prev}</button>
        <button type="button" class="round-btn viewer-next" aria-label="Next image">${icon.next}</button>
        <span class="counter"></span>` : ''}
        <span class="viewer-hint">${icon.expand} Full screen</span>
      </div>
      ${many ? `<div class="thumbs">${images.map((img, i) => `
        <button type="button" class="thumb" aria-label="Show image ${i + 1}"><img src="${esc(img.src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}`;
    const img = root.querySelector('.viewer-img');
    const counter = root.querySelector('.counter');
    const thumbs = Array.from(root.querySelectorAll('.thumb'));
    let at = 0;
    function show(n) {
      at = (n + images.length) % images.length;
      img.src = images[at].src;
      img.alt = images[at].alt;
      if (counter) counter.textContent = `${at + 1} / ${images.length}`;
      thumbs.forEach((t, i) => t.classList.toggle('active', i === at));
      // keep the active thumbnail in view without scrolling the page
      const strip = root.querySelector('.thumbs');
      if (strip && thumbs[at]) {
        const t = thumbs[at], left = t.offsetLeft - strip.offsetLeft;
        if (left < strip.scrollLeft) strip.scrollLeft = left;
        else if (left + t.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = left + t.offsetWidth - strip.clientWidth;
      }
    }
    thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    if (many) {
      root.querySelector('.viewer-prev').addEventListener('click', () => show(at - 1));
      root.querySelector('.viewer-next').addEventListener('click', () => show(at + 1));
      swipe(root.querySelector('.viewer-stage'), () => show(at + 1), () => show(at - 1));
    }
    root.querySelector('.viewer-open').addEventListener('click', (e) =>
      lightbox.open(images, at, e.currentTarget, (i) => show(i)));
    show(0);
  }

  // Swipe left / right on touch screens
  function swipe(el, onLeft, onRight) {
    let x0 = null, y0 = null;
    el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? onLeft : onRight)();
      x0 = null;
    });
  }

  // ---------- Full-screen photo view ----------
  const lightbox = (() => {
    let box = null, images = [], at = 0, opener = null, onChange = null;
    function build() {
      box = document.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Photo viewer');
      box.innerHTML = `
        <button type="button" class="round-btn lightbox-close" aria-label="Close">${icon.close}</button>
        <button type="button" class="round-btn lightbox-prev" aria-label="Previous photo">${icon.prev}</button>
        <img class="lightbox-img" src="" alt="">
        <button type="button" class="round-btn lightbox-next" aria-label="Next photo">${icon.next}</button>
        <span class="counter"></span>`;
      document.body.appendChild(box);
      box.addEventListener('click', (e) => { if (e.target === box) close(); });
      box.querySelector('.lightbox-close').addEventListener('click', close);
      box.querySelector('.lightbox-prev').addEventListener('click', () => show(at - 1));
      box.querySelector('.lightbox-next').addEventListener('click', () => show(at + 1));
      swipe(box, () => show(at + 1), () => show(at - 1));
      document.addEventListener('keydown', (e) => {
        if (!box.classList.contains('open')) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') show(at - 1);
        else if (e.key === 'ArrowRight') show(at + 1);
        else if (e.key === 'Tab') { // keep focus inside
          const f = Array.from(box.querySelectorAll('button')).filter((b) => !b.hidden);
          const i = f.indexOf(document.activeElement);
          e.preventDefault();
          f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
      });
    }
    function show(n) {
      at = (n + images.length) % images.length;
      const img = box.querySelector('.lightbox-img');
      img.src = images[at].src;
      img.alt = images[at].alt;
      box.querySelector('.counter').textContent = `${at + 1} / ${images.length}`;
      if (onChange) onChange(at);
    }
    function open(list, index, from, changed) {
      if (!box) build();
      images = list; opener = from || null; onChange = changed || null;
      const many = images.length > 1;
      box.querySelector('.lightbox-prev').hidden = !many;
      box.querySelector('.lightbox-next').hidden = !many;
      box.querySelector('.counter').hidden = !many;
      show(index);
      box.classList.add('open');
      document.body.classList.add('no-scroll');
      box.querySelector('.lightbox-close').focus();
    }
    function close() {
      box.classList.remove('open');
      document.body.classList.remove('no-scroll');
      if (opener) opener.focus();
    }
    return { open };
  })();
});