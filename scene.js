{
  const host = document.getElementById('scene');
  const ok = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } })();
  if (window.THREE && ok) start();

  function start() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.prepend(R.domElement);
    host.classList.add('live');

    const S = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    cam.position.set(10, 8.2, 10); cam.lookAt(0, 0, 0);
    const G = new THREE.Group(); S.add(G);

    S.add(new THREE.AmbientLight(0xffffff, 0.78));
    const sun = new THREE.DirectionalLight(0xffffff, 0.42); sun.position.set(-4, 10, 6); S.add(sun);

    // theme colours, read from the page so light and dark both work
    const T = { face: new THREE.Color(), edge: new THREE.Color(), blue: new THREE.Color(), grid: new THREE.Color(), soft: new THREE.Color() };
    const all = []; // { mat, line } pairs to recolour
    function readTheme() {
      const cs = getComputedStyle(document.documentElement);
      const dark = (() => { const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g); return m && (+m[0] + +m[1] + +m[2]) < 200; })();
      T.face.set(dark ? '#121212' : '#ffffff');
      T.edge.set(dark ? '#e6e6e6' : '#0a0a0a');
      T.blue.set(dark ? '#4d74ff' : '#1f4bff');
      T.grid.set(dark ? '#262626' : '#e6e6e6');
      T.soft.set(dark ? '#1a2550' : '#dfe6ff');
      grid.material.color.copy(T.grid); grid.material.needsUpdate = true;
      linkMat.color.copy(dark ? new THREE.Color('#3a3a3a') : new THREE.Color('#c4c4c4'));
      dotMat.color.copy(T.blue);
      vpcMat.color.copy(T.edge);
    }

    // ground grid
    const grid = new THREE.GridHelper(13, 26); grid.material.vertexColors = false; grid.material.transparent = true; grid.material.opacity = .55; grid.position.y = -0.001; G.add(grid);

    // building blocks: white solids with drawn black edges
    function solid(geo, x, y, z, parent) {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
      const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: 0x000000 }));
      m.add(line); parent.add(m); all.push({ mat, line: line.material, node: parent });
      return m;
    }
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

    const N = {};
    function node(id, x, z, label, build) {
      const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
      build(g);
      const tag = document.createElement('span'); tag.className = 'tg'; tag.textContent = label; host.append(tag);
      let top = 0; g.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); top = Math.max(top, o.position.y + o.geometry.boundingBox.max.y); } });
      N[id] = { g, tag, h: 0, top: top + .18, grow: 0 };
    }

    node('cells', -4.1, 1.7, 'Battery data', g => {
      [-.45, 0, .45].forEach((dx, i) => { solid(box(.34, 1.05, .34), dx, .525, 0, g); solid(new THREE.CylinderGeometry(.08, .08, .1, 16), dx, 1.1, 0, g); });
    });
    node('etl', -2.0, 0, 'Python ETL', g => {
      solid(box(1.1, .55, .7), 0, .275, 0, g);
      [-.3, 0, .3].forEach(dx => solid(box(.12, .35, .5), dx, .72, 0, g));
    });
    node('storage', 0, 2.0, 'Snowflake and S3', g => {
      [0, .38, .76].forEach(y => solid(new THREE.CylinderGeometry(.55, .55, .32, 40), 0, y + .16, 0, g));
    });
    node('workers', 0, -2.2, 'Celery and Redis', g => {
      [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]].forEach(([dx, dz]) => solid(box(.42, .42, .42), dx, .21, dz, g));
      solid(box(.42, .42, .42), 0, .63, 0, g);
    });
    node('api', 2.0, 0, 'FastAPI', g => {
      solid(box(.95, .8, .95), 0, .4, 0, g);
      solid(box(.6, .14, .6), 0, .87, 0, g);
    });
    node('dash', 4.1, 1.9, 'Dashboards and LLM', g => {
      const s = solid(box(1.5, 1.0, .07), 0, .95, 0, g); s.rotation.y = Math.PI / 4;
      solid(box(.08, .45, .08), 0, .22, 0, g);
      solid(box(.6, .04, .4), 0, .02, 0, g);
      [.25, .5, .38, .7].forEach((h, i) => { const b = solid(box(.16, h, .03), 0, .55 + h / 2, 0, g); b.rotation.y = Math.PI / 4; const off = -.42 + i * .28; b.position.x = off * .707 + .05; b.position.z = -off * .707 + .05; });
    });

    // AWS boundary drawn as a dashed box around the cloud side
    const vpcGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.9, 1.9, 6.1));
    const vpcMat = new THREE.LineDashedMaterial({ color: 0x000000, dashSize: .16, gapSize: .12 });
    const vpc = new THREE.LineSegments(vpcGeo, vpcMat); vpc.computeLineDistances(); vpc.position.set(0, .95, -.1); G.add(vpc);
    const vpcTag = document.createElement('span'); vpcTag.className = 'tg'; vpcTag.textContent = 'AWS, built with Terraform'; host.append(vpcTag);
    N.vpc = { g: vpc, tag: vpcTag, h: 0, grow: 0, top: 0, anchor: new THREE.Vector3(-2.95, 1.95, -3.15) };

    // links with data flowing along them
    const linkMat = new THREE.LineBasicMaterial({ color: 0xc4c4c4 });
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x1f4bff });
    const dotGeo = new THREE.SphereGeometry(.065, 12, 10);
    const links = [];
    function link(a, b) {
      const A = N[a].g.position.clone().setY(.06), B = N[b].g.position.clone().setY(.06);
      const mid = A.clone().add(B).multiplyScalar(.5);
      const c = new THREE.CatmullRomCurve3([A, new THREE.Vector3(A.x, .06, mid.z), new THREE.Vector3(B.x, .06, mid.z), B], false, 'catmullrom', .05);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(60)), linkMat); G.add(line);
      const dots = [0, .33, .66].map(o => { const d = new THREE.Mesh(dotGeo, dotMat); d.userData.o = o; G.add(d); return d; });
      links.push({ c, dots, a, b, line });
    }
    link('cells', 'etl'); link('etl', 'storage'); link('storage', 'api'); link('api', 'workers'); link('workers', 'storage'); link('api', 'dash');

    readTheme();
    new MutationObserver(() => { readTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readTheme);

    // the story: every element with data-hl lights its parts while it's in the middle of the screen
    const ALL = ['cells', 'etl', 'storage', 'workers', 'api', 'dash', 'vpc'];
    const parse = e => { const v = (e.dataset.hl || '').trim(); return { hl: v === 'all' ? ALL : v ? v.split(/\s*,\s*/) : [], yaw: +(e.dataset.yaw || 0), s: e.dataset.s || '' }; };
    const els = [...document.querySelectorAll('[data-hl]:not(.hov)')];
    const acts = els.map(parse);
    const hud = document.getElementById('stage');
    let marks = [], hover = null;
    const measure = () => { marks = els.map(e => { const r = e.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; }); };
    function act() {
      if (hover) return hover;
      const on = document.querySelector('dialog[open][data-hl]') || document.querySelector('.slide.on[data-hl]') || document.querySelector('.solo[data-hl]');
      if (on) { if (on !== act.el) { act.el = on; act.v = parse(on); } return act.v; }
      const y = scrollY; let i = 0, best = Infinity;
      marks.forEach((m, k) => { const d = Math.abs(y - m); if (d < best) { best = d; i = k; } });
      return acts[i] || { hl: [], yaw: 0, s: '' };
    }
    document.querySelectorAll('.hov[data-hl]').forEach(e => {
      const on = () => { hover = parse(e); if (!hover.s) hover.s = e.querySelector('b')?.textContent || ''; };
      const off = () => { hover = null; };
      e.addEventListener('mouseenter', on); e.addEventListener('mouseleave', off);
      e.addEventListener('focus', on); e.addEventListener('blur', off);
    });

    let wide = true;
    function size() {
      const w = innerWidth, h = innerHeight; wide = w > 900;
      R.setSize(w, h, false);
      const pr = wide ? Math.min(w * .66, (document.querySelector('main .panel')?.getBoundingClientRect().right || 700) + 20) : 0;
      const region = wide ? Math.min(w * .5, (w - pr) * 1.05, h * .95) : Math.min(w * 1.1, h * .62), k = 12.2 / region;
      const cx = wide ? pr + (w - pr) / 2 : w * .5, cy = wide ? h * .52 : h * .23;
      cam.left = -cx * k; cam.right = (w - cx) * k; cam.top = cy * k; cam.bottom = -(h - cy) * k;
      cam.updateProjectionMatrix();
      measure();
    }
    addEventListener('resize', size); size();
    new ResizeObserver(measure).observe(document.body);

    let dragYaw = 0, drag = null, yaw = 0;
    const cv = R.domElement;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: dragYaw }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (drag) dragYaw = drag.y + (e.clientX - drag.x) * .008; });
    const end = () => { drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

    const order = ['cells', 'etl', 'storage', 'workers', 'api', 'dash', 'vpc'];
    const t0 = performance.now(), v = new THREE.Vector3(), col = new THREE.Color();
    let lastS = '';
    function frame(now) {
      const el = (now - t0) / 1000, a = act();
      yaw += (a.yaw - yaw) * (reduce ? 1 : .05);
      G.rotation.y = yaw + dragYaw;
      // build-up on load, one part after another
      order.forEach((id, i) => {
        const n = N[id];
        n.grow = reduce ? 1 : Math.min(1, Math.max(0, (el - .25 - i * .22) / .55));
        const e = 1 - Math.pow(1 - n.grow, 3);
        if (id === 'vpc') { n.g.scale.set(1, Math.max(.001, e), 1); vpcMat.opacity = e; vpcMat.transparent = true; }
        else n.g.scale.set(1, Math.max(.001, e), 1);
        n.h += ((a.hl.includes(id) ? 1 : 0) - n.h) * (reduce ? 1 : .1);
        n.tag.classList.toggle('on', a.hl.includes(id));
      });
      all.forEach(p => {
        const h = Object.values(N).find(n => n.g === p.node)?.h || 0;
        p.mat.color.copy(T.face).lerp(T.soft, h);
        p.line.color.copy(T.edge).lerp(T.blue, h);
      });
      vpcMat.color.copy(T.edge).lerp(T.blue, N.vpc.h);
      const flow = order.slice(0, 6).every(id => N[id].grow >= 1);
      links.forEach(l => {
        const lit = Math.max(N[l.a].h, N[l.b].h);
        l.dots.forEach(d => {
          d.visible = flow;
          if (!flow) return;
          const t = reduce ? d.userData.o : (el * (.18 + lit * .22) + d.userData.o) % 1;
          d.position.copy(l.c.getPoint(t)).setY(.12);
          d.scale.setScalar(.7 + lit * .6);
        });
      });
      R.render(S, cam);
      // labels follow their parts
      const w = innerWidth, h = innerHeight;
      for (const id in N) {
        const n = N[id];
        if (n.anchor) v.copy(n.anchor); else v.set(0, n.top, 0).add(n.g.position);
        v.applyMatrix4(G.matrixWorld).project(cam);
        n.tag.style.transform = `translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px) translate(-50%,-100%)`;
        n.tag.style.opacity = n.grow;
      }
      if (hud && a.s && a.s !== lastS) { hud.textContent = a.s; lastS = a.s; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
}

