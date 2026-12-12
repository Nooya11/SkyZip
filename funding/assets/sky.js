// 절차적 하늘 그림 (시연용). paintSky(canvas, slot, seed)
(() => {
  const P = {
    dawn:    { g: ['#2B3563', '#6E6A9E', '#C99BB0', '#F4C4A6'], cloud: ['#F6C7C0', '#B79AC0'], n: 3, sun: null },
    morning: { g: ['#5E9AD6', '#93BFE6', '#CFE4F4', '#EEF4F6'], cloud: ['#FFFFFF', '#DCE7F0'], n: 4, sun: null },
    noon:    { g: ['#2F7FCF', '#5FA3E2', '#9ECBF0', '#D8ECF8'], cloud: ['#FFFFFF', '#E3ECF4'], n: 5, sun: null },
    evening: { g: ['#3F4683', '#9C6E9E', '#E8907A', '#F8C98C'], cloud: ['#F6B08C', '#8E6A98'], n: 4, sun: '#FFE2A8' },
    night:   { g: ['#0B1029', '#18204A', '#2C3770', '#4A5592'], cloud: ['#3C4778', '#2A335E'], n: 2, sun: null },
  };
  function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
  window.paintSky = (c, slot, seed = 1) => {
    const p = P[slot], r = rng(seed), W = c.width, H = c.height, x = c.getContext('2d');
    const jit = (h, a = 14) => '#' + h.slice(1).match(/../g).map((v) => Math.max(0, Math.min(255, parseInt(v, 16) + Math.round((r() - 0.5) * a)))).map((v) => v.toString(16).padStart(2, '0')).join('');
    const g = x.createLinearGradient(0, 0, 0, H);
    p.g.forEach((col, i) => g.addColorStop(i / (p.g.length - 1), jit(col)));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (p.sun) { const s = x.createRadialGradient(W * 0.7, H * 0.86, 4, W * 0.7, H * 0.86, W * 0.55); s.addColorStop(0, p.sun); s.addColorStop(1, 'rgba(255,226,168,0)'); x.fillStyle = s; x.fillRect(0, 0, W, H); }
    if (slot === 'night') {
      for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,255,240,${0.3 + r() * 0.7})`; const rr = r() * 1.6 + 0.3; x.beginPath(); x.arc(r() * W, r() * H * 0.8, rr * W / 600, 0, 7); x.fill(); }
      x.fillStyle = '#F5EFD6'; x.beginPath(); x.arc(W * 0.74, H * 0.2, W * 0.07, 0, 7); x.fill();
      x.fillStyle = jit(p.g[0], 0); x.beginPath(); x.arc(W * 0.77, H * 0.185, W * 0.065, 0, 7); x.fill();
    }
    x.filter = `blur(${W / 110}px)`;
    for (let k = 0; k < p.n; k++) {
      const cx = r() * W, cy = H * (0.08 + r() * 0.5), sc = W * (0.04 + r() * 0.07);
      for (let j = 0; j < 7; j++) {
        const px = cx + (r() - 0.5) * sc * 3, py = cy + (r() - 0.5) * sc * 0.7, pr = sc * (0.5 + r() * 0.6);
        const cg = x.createRadialGradient(px, py - pr * 0.3, pr * 0.1, px, py, pr);
        cg.addColorStop(0, p.cloud[0]); cg.addColorStop(0.7, p.cloud[0] + 'cc'); cg.addColorStop(1, p.cloud[1] + '00');
        x.globalAlpha = slot === 'night' ? 0.45 : 0.8; x.fillStyle = cg; x.save(); x.translate(px, py); x.scale(1.7, 1); x.beginPath(); x.arc(0, 0, pr, 0, 7); x.restore(); x.fill();
      }
    }
    x.filter = 'none'; x.globalAlpha = 1;
    // 아래쪽 지붕/전깃줄 실루엣 → 일상 느낌
    x.fillStyle = slot === 'night' ? '#070A1A' : slot === 'evening' ? '#3A2C3E' : slot === 'dawn' ? '#2A2642' : 'rgba(50,60,70,0.85)';
    x.beginPath(); x.moveTo(0, H);
    let hx = 0; while (hx < W) { const w = W * (0.12 + r() * 0.15), h = H * (0.05 + r() * 0.07); x.lineTo(hx, H - h); x.lineTo(hx + w * 0.5, H - h - W * 0.05); x.lineTo(hx + w, H - h); hx += w; }
    x.lineTo(W, H); x.fill();
    x.strokeStyle = x.fillStyle; x.lineWidth = Math.max(1, W / 400);
    x.beginPath(); x.moveTo(0, H * 0.72); x.quadraticCurveTo(W * 0.5, H * 0.79, W, H * 0.7); x.stroke();
  };
})();
