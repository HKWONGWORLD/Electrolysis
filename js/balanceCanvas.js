// Interactive Canvas Electron Balance Scale & Particle Stoichiometry
window.BalanceCanvasController = function (canvasEl) {
  const ctx = canvasEl.getContext("2d");
  let width = 640;
  let height = 310;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  let scenario = null;
  let catMult = 1;
  let anoMult = 1;
  let lang = "en";

  let currentTilt = 0; // radians
  let sparkleT = 0;

  function resize() {
    const rect = canvasEl.parentElement.getBoundingClientRect();
    width = Math.max(300, rect.width);
    height = Math.max(260, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setState(newScenario, newCatMult, newAnoMult, newLang) {
    scenario = newScenario;
    catMult = newCatMult;
    anoMult = newAnoMult;
    lang = newLang;
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!scenario) return;

    const t = window.I18N[lang];
    const leftE = catMult * scenario.cathode.e;
    const rightE = anoMult * scenario.anode.e;
    const isBalanced = leftE === rightE;

    // Compute desired beam angle: heavier side dips down!
    const diff = rightE - leftE;
    const targetTilt = Math.max(-0.22, Math.min(0.22, diff * 0.042));
    currentTilt += (targetTilt - currentTilt) * 0.14;

    const pivotX = width / 2;
    const pivotY = height * 0.34;
    const armHalf = Math.min(width * 0.31, 200);

    // Draw warm wooden pedestal & pivot
    ctx.fillStyle = "#C79C6E";
    ctx.beginPath();
    ctx.moveTo(pivotX - 38, height * 0.66);
    ctx.lineTo(pivotX + 38, height * 0.66);
    ctx.lineTo(pivotX + 10, pivotY + 10);
    ctx.lineTo(pivotX - 10, pivotY + 10);
    ctx.closePath();
    ctx.fill();

    // Base plank
    roundRect(ctx, pivotX - 72, height * 0.66, 144, 12, 6);
    ctx.fillStyle = "#A97B4F";
    ctx.fill();

    // Balance Beam
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(currentTilt);

    roundRect(ctx, -armHalf - 10, -6, (armHalf + 10) * 2, 12, 6);
    ctx.fillStyle = isBalanced ? "#2C8A7B" : "#8B5E34";
    ctx.fill();

    // Left Pan & Right Pan coordinates in world space
    const lx = pivotX + Math.cos(currentTilt) * (-armHalf);
    const ly = pivotY + Math.sin(currentTilt) * (-armHalf);
    const rx = pivotX + Math.cos(currentTilt) * armHalf;
    const ry = pivotY + Math.sin(currentTilt) * armHalf;
    ctx.restore();

    // Pivot pin
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 10, 0, Math.PI * 2);
    ctx.fillStyle = isBalanced ? "#F4C150" : "#E89B3C";
    ctx.fill();
    ctx.strokeStyle = "#694119";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw Hanging Pans with Electron Tokens
    drawPan(lx, ly, leftE, `${t.balanceScaleLeft}: ${leftE} e⁻`, "#36689E", "#E3EFFA", isBalanced);
    drawPan(rx, ry, rightE, `${t.balanceScaleRight}: ${rightE} e⁻`, "#C85A3B", "#FCE5DD", isBalanced);

    // Top status pill
    const statusText = isBalanced
      ? `${t.balancePromptPerfect} (${t.balanceCancelNote.replace("{n}", leftE)})`
      : t.balancePromptAdjust;
    drawStatusPill(pivotX, 24, statusText, isBalanced);

    // Bottom Particle Stoichiometry Preview (shows how many atoms/molecules form!)
    drawStoichStrip(isBalanced);

    // Celebratory gentle sparkles when balanced
    if (isBalanced) {
      drawSparkles(pivotX, pivotY - 12);
    }
  }

  function drawPan(x, y, eCount, label, accent, softBg, isBalanced) {
    const panY = y + 48;
    const panW = 112;

    // Hanging strings
    ctx.strokeStyle = "#9C7B5B";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - panW * 0.42, panY);
    ctx.moveTo(x, y);
    ctx.lineTo(x + panW * 0.42, panY);
    ctx.stroke();

    // Pan dish
    roundRect(ctx, x - panW / 2, panY, panW, 10, 5);
    ctx.fillStyle = isBalanced ? "#2C8A7B" : accent;
    ctx.fill();

    // Electron tokens stacked neatly above pan
    const maxCols = 4;
    const r = 10;
    for (let i = 0; i < eCount; i++) {
      const col = i % maxCols;
      const row = Math.floor(i / maxCols);
      const countInRow = Math.min(maxCols, eCount - row * maxCols);
      const ex = x + (col - (countInRow - 1) / 2) * 23;
      const ey = panY - 13 - row * 22;

      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fillStyle = "#FFD35C";
      ctx.fill();
      ctx.strokeStyle = isBalanced ? "#1F6B5F" : "#9E600B";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = "#4D2C00";
      ctx.font = "800 9.5px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("e⁻", ex, ey + 0.5);
    }

    // Label below pan
    ctx.fillStyle = isBalanced ? "#185C50" : accent;
    ctx.font = "800 12px -apple-system, PingFang TC, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, panY + 26);
  }

  function drawStoichStrip(isBalanced) {
    const stripY = height - 74;
    roundRect(ctx, 16, stripY, width - 32, 60, 12);
    ctx.fillStyle = isBalanced ? "#ECF8F4" : "#FFF8ED";
    ctx.fill();
    ctx.strokeStyle = isBalanced ? "#9CD8C9" : "#E5CFAF";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const leftX = width * 0.28;
    const rightX = width * 0.72;

    // Cathode product count
    const catProdCount = catMult * scenario.cathode.products[0].n;
    const anoProdCount = anoMult * scenario.anode.products[0].n;

    drawProductCluster(leftX, stripY + 30, catProdCount, scenario.cathode.particle, `${catProdCount} × ${scenario.cathode.products[0].s}`);
    drawProductCluster(rightX, stripY + 30, anoProdCount, scenario.anode.particle, `${anoProdCount} × ${scenario.anode.products[0].s}`);

    // Center colon / arrow
    ctx.fillStyle = isBalanced ? "#1B685B" : "#8A6D53";
    ctx.font = "800 15px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isBalanced ? "⚖️  =" : "vs", width / 2, stripY + 30);
  }

  function drawProductCluster(cx, cy, count, particle, caption) {
    const displayCount = Math.min(count, 6);
    const startX = cx - ((displayCount - 1) * 18) / 2;
    for (let i = 0; i < displayCount; i++) {
      const px = startX + i * 18;
      const py = cy - 9;
      if (particle.shape === "diatomic") {
        ctx.beginPath();
        ctx.arc(px - 4, py, 6, 0, Math.PI * 2);
        ctx.arc(px + 4, py, 6, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.fill();
      }
    }

    ctx.fillStyle = "#3B281A";
    ctx.font = "800 11.5px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(caption, cx, cy + 14);
  }

  function drawStatusPill(cx, cy, text, isBalanced) {
    ctx.save();
    ctx.font = "800 12px -apple-system, PingFang TC, sans-serif";
    const w = Math.min(width - 24, ctx.measureText(text).width + 28);
    roundRect(ctx, cx - w / 2, cy - 14, w, 28, 14);
    ctx.fillStyle = isBalanced ? "#DEF3EE" : "#FDEBD2";
    ctx.fill();
    ctx.strokeStyle = isBalanced ? "#7AC7B5" : "#E9BE82";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isBalanced ? "#165B4F" : "#8A470A";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  function drawSparkles(cx, cy) {
    for (let i = 0; i < 6; i++) {
      const ang = sparkleT * 1.4 + (i * Math.PI) / 3;
      const r = 22 + Math.sin(sparkleT * 3 + i) * 5;
      const sx = cx + Math.cos(ang) * r;
      const sy = cy + Math.sin(ang) * (r * 0.45);
      ctx.fillStyle = "rgba(240, 178, 52, 0.85)";
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  let last = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    sparkleT += dt;
    draw();
    requestAnimationFrame(loop);
  }

  const ro = new ResizeObserver(() => resize());
  ro.observe(canvasEl.parentElement);
  resize();
  requestAnimationFrame(loop);

  return { setState };
};
