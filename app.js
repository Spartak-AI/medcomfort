(() => {
  const S = window.SITE || {};
  const V = S.versoes.a;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;
  const FUNDO = "#040a0a";

  const cine = document.querySelector(".cine");
  const canvas = cine.querySelector(".cine-canvas");
  const ctx = canvas.getContext("2d");
  const total = V.total;
  const padrao = celular ? V.mobile : V.desktop;
  const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
  const quadros = new Array(total);
  const momentos = [...cine.querySelectorAll(".momento")];
  const topo = document.querySelector(".topo");
  let alvo = 0, atual = 0, desenhado = -1;

  const carregar = (i) => {
    if (quadros[i]) return quadros[i];
    const img = new Image();
    img.decoding = "async";
    img.src = src(i);
    img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
    let tentativas = 0;
    img.onerror = () => { if (tentativas++ < 3) setTimeout(() => { img.src = src(i) + "?r=" + tentativas; }, 600 * tentativas); };
    return (quadros[i] = img);
  };
  carregar(0);
  if (!reduzir) {
    const fila = [];
    for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
    let k = 0;
    const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
    lote();
  }
  const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
  const maisProximo = (i) => {
    for (let d = 0; d < total; d++) {
      if (pronto(i - d)) return i - d;
      if (pronto(i + d)) return i + d;
    }
    return -1;
  };

  // Раскладка кадра: в студии кровать меньше и справа (слева панель с текстом),
  // в отделении — кадр на весь экран. Между ними плавный переход.
  const lerp = (a, b, t) => a + (b - a) * t;
  function raskladka(p, W, H, cw, ch) {
    let estudio, sala;
    if (celular) {
      const sE = (cw * 1.5) / W;
      estudio = { s: sE, cx: cw * 0.5, cy: ch * 0.36 };
      const sS = Math.max(cw / W, (ch * 0.6) / H);
      sala = { s: sS, cx: cw / 2 + W * sS * 0.08, cy: ch * 0.3 };
    } else {
      const sE = (ch * 0.86) / H;
      estudio = { s: sE, cx: cw * 0.66, cy: ch * 0.54 };
      const sS = Math.max(cw / W, ch / H);
      sala = { s: sS, cx: cw / 2, cy: ch / 2 };
    }
    const [a, b] = V.troca;
    let t = (p - a) / Math.max(b - a, 1e-6);
    t = Math.min(1, Math.max(0, t));
    t = t * t * (3 - 2 * t);
    return { t, s: lerp(estudio.s, sala.s, t), cx: lerp(estudio.cx, sala.cx, t), cy: lerp(estudio.cy, sala.cy, t) };
  }

  const ajustar = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    desenhado = -1;
    desenhar(Math.round(atual), true);
  };

  function desenhar(i, forcar) {
    const j = maisProximo(i);
    if (j < 0 || (j === desenhado && !forcar)) return;
    const img = quadros[j];
    const cw = canvas.width, ch = canvas.height, W = img.naturalWidth, H = img.naturalHeight;
    const r = raskladka(j / (total - 1), W, H, cw, ch);
    const w = W * r.s, h = H * r.s;
    ctx.fillStyle = FUNDO;
    ctx.fillRect(0, 0, cw, ch);
    const x = r.cx - w / 2, y = r.cy - h / 2;
    ctx.drawImage(img, x, y, w, h);
    // края кадра растворяются в фон страницы (в студии); в отделении кадр на весь экран
    if (r.t < 1) {
      ctx.globalAlpha = 1 - r.t;
      const borda = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => {
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, FUNDO); g.addColorStop(1, "rgba(4,10,10,0)");
        ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      };
      const fx = w * 0.16, fy = h * 0.2;
      borda(x - 1, y, x + fx, y + h, x, 0, x + fx, 0);
      borda(x + w - fx, y, x + w + 1, y + h, x + w, 0, x + w - fx, 0);
      borda(x, y - 1, x + w, y + fy, 0, y, 0, y + fy);
      borda(x, y + h - fy, x + w, y + h + 1, 0, y + h, 0, y + h - fy);
      ctx.globalAlpha = 1;
    }
    if (celular && r.t > 0) { // телефон: низ кадра отделения уходит в фон под текстом
      const fy = h * 0.22, g = ctx.createLinearGradient(0, y + h - fy, 0, y + h);
      g.addColorStop(0, "rgba(4,10,10,0)"); g.addColorStop(1, FUNDO);
      ctx.globalAlpha = r.t; ctx.fillStyle = g; ctx.fillRect(x, y + h - fy, w, fy + 1); ctx.globalAlpha = 1;
    }
    desenhado = j;
  }

  const progresso = () => {
    const r = cine.getBoundingClientRect();
    const curso = cine.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, -r.top / (curso || 1)));
  };
  const atualizarMomentos = (p) => {
    momentos.forEach((m, k) => {
      const [de, ate] = V.momentos[k];
      m.classList.toggle("ativo", p >= de && (p < ate || ate >= 1));
    });
    cine.classList.toggle("andou", p > 0.02);
    topo && topo.classList.toggle("claro", p > V.troca[1] + 0.02 || scrollY > cine.offsetHeight - innerHeight);
  };
  const quadro = () => {
    alvo = progresso() * (total - 1);
    atual += (alvo - atual) * 0.18;
    if (Math.abs(alvo - atual) < 0.05) atual = alvo;
    desenhar(Math.round(atual));
    atualizarMomentos(atual / (total - 1));
    requestAnimationFrame(quadro);
  };

  addEventListener("resize", ajustar);
  ajustar();
  if (reduzir) atualizarMomentos(0);
  else requestAnimationFrame(quadro);
})();
