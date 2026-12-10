/* Appalachian Puzzle Circle: shared script. Draws the wooded ridges, grows the bar charts once, and nothing else moves. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();
  const SVGNS = 'http://www.w3.org/2000/svg';
  function rng(seed){ return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  function ridgePath(W, H, base, amp, seed, step){
    const r = rng(seed); const ph = [r()*6, r()*6, r()*6]; const k = [1.3 + r(), 3.1 + r()*1.5, 7 + r()*3];
    const ys = []; const n = Math.ceil(W / step) + 1;
    for (let i = 0; i <= n; i++){
      const x = i * step, t = x / W * Math.PI * 2;
      ys.push([x, base - amp * (0.55*Math.sin(t*k[0]+ph[0]) + 0.3*Math.sin(t*k[1]+ph[1]) + 0.15*Math.sin(t*k[2]+ph[2]))]);
    }
    let d = `M0 ${H} L${ys[0][0]} ${ys[0][1]}`;
    for (let i = 1; i < ys.length; i++){ const [x0,y0] = ys[i-1], [x1,y1] = ys[i]; d += ` Q${x0} ${y0} ${(x0+x1)/2} ${(y0+y1)/2}`; }
    d += ` L${W} ${ys[ys.length-1][1]} L${W} ${H} Z`;
    return {d, at: x => { const i = Math.min(ys.length-1, Math.max(0, Math.round(x/step))); return ys[i][1]; }};
  }
  function crown(cx, cy, rx, ry, r){
    const n = 7, q = [];
    for (let i = 0; i < n; i++){ const a = -Math.PI/2 + i*2*Math.PI/n + (r()-.5)*.35; const k = .82 + r()*.24; q.push([cx + Math.cos(a)*rx*k, cy + Math.sin(a)*ry*k]); }
    let d = '';
    for (let i = 0; i <= n; i++){ const [x0,y0] = q[i%n], [x1,y1] = q[(i+1)%n]; const mx = ((x0+x1)/2).toFixed(1), my = ((y0+y1)/2).toFixed(1);
      d += i ? ` Q${x0.toFixed(1)} ${y0.toFixed(1)} ${mx} ${my}` : `M${mx} ${my}`; }
    return d + 'Z';
  }
  function trees(g, ridge, W, scale, seed, colors, density, trunk){
    const r = rng(seed);
    for (let x = -10; x < W + 10; x += (15 + r()*17) * scale / density){
      const rad = (9 + r()*11) * scale, base = ridge.at(x);
      if (r() < 0.16){
        const h = rad*3.1, w = rad*1.05, p = document.createElementNS(SVGNS, 'path');
        p.setAttribute('d', `M${x} ${base - h} L${x + w*.55} ${base - h*.55} L${x + w*.32} ${base - h*.55} L${x + w} ${base + rad*.2} L${x - w} ${base + rad*.2} L${x - w*.32} ${base - h*.55} L${x - w*.55} ${base - h*.55}Z`);
        p.setAttribute('fill', '#2E4A3A'); g.appendChild(p); continue;
      }
      const cy = base - rad*0.55 - r()*rad*0.5;
      if (trunk){ const t = document.createElementNS(SVGNS, 'path'); t.setAttribute('d', `M${x} ${cy} L${x} ${base + rad}`); t.setAttribute('stroke', '#2B2119'); t.setAttribute('stroke-width', Math.max(1.5, rad*.16).toFixed(1)); g.appendChild(t); }
      const c = document.createElementNS(SVGNS, 'path');
      c.setAttribute('d', crown(x, cy, rad*0.92, rad*1.12, r));
      c.setAttribute('fill', colors[Math.floor(r()*colors.length)]);
      g.appendChild(c);
    }
  }
  function drawRidges(){
    const leaves = [css('--leaf-gold'), css('--leaf-amber'), css('--leaf-red'), css('--leaf-olive')];
    document.querySelectorAll('svg.ridges').forEach(svg => {
      svg.textContent = '';
      const b = svg.getBoundingClientRect(); const W = Math.max(320, b.width), H = Math.max(60, b.height);
      const seed = +svg.dataset.seed || 131, sc = W < 700 ? 0.75 : W / 1440, step = Math.max(8, W/90);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
      const L = svg.dataset.layers === 'foot' ? [
        {base: H*0.42, amp: H*0.14, seed, fill: css('--ridge-3'), trees: leaves, dens: .9},
        {base: H*0.78, amp: H*0.10, seed: seed + 20, fill: css('--foot'), trees: leaves, dens: 1.1, big: 1.15, trunk: true}
      ] : [
        {base: H*0.30, amp: H*0.12, seed: seed + 40, fill: css('--ridge-1')},
        {base: H*0.48, amp: H*0.11, seed: seed + 60, fill: css('--ridge-2')},
        {base: H*0.68, amp: H*0.09, seed, fill: css('--ridge-3'), trees: leaves, dens: .9},
        {base: H*0.90, amp: H*0.05, seed: seed + 20, fill: css('--ridge-4'), trees: leaves, dens: 1.1, big: 1.2, trunk: true}
      ];
      L.forEach(l => {
        const g = document.createElementNS(SVGNS, 'g'), ridge = ridgePath(W, H, l.base, l.amp, l.seed, step);
        if (l.trees) trees(g, ridge, W, sc * (l.big || 1), l.seed + 5, l.trees, l.dens, l.trunk);
        const p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', ridge.d); p.setAttribute('fill', l.fill);
        g.appendChild(p); svg.appendChild(g);
      });
    });
  }
  let lastW = 0, rt;
  const redraw = () => { if (root.clientWidth !== lastW){ lastW = root.clientWidth; drawRidges(); } };
  redraw();
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(redraw, 150); });

  /* the one scroll motion: bars and meters grow once when they first come into view */
  const grow = [...document.querySelectorAll('[data-grow]')];
  if (grow.length && !reduce && 'IntersectionObserver' in window){
    root.classList.add('anim');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('on'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -12% 0px'});
    grow.forEach(el => io.observe(el));
  }

  /* close the phone menu after a tap */
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => a.closest('details').removeAttribute('open')));

  /* team headshots: show initials when a photo is missing */
  document.querySelectorAll('.shot img').forEach(img => {
    const fail = () => img.parentElement.classList.add('noimg');
    if (img.complete && !img.naturalWidth) fail();
    img.addEventListener('error', fail);
  });
  window.PC = {rng, SVGNS, reduce};
})();
