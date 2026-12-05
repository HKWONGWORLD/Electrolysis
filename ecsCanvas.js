// Interactive Canvas Electrochemical Series & Factor Reason Visualizer
window.EcsCanvasController = function (canvasEl) {
  const ctx = canvasEl.getContext("2d");
  let width = 340;
  let height = 280;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  let analysis = null;
  let lang = "en";
  let pulseT = 0;

  function resize() {
    const rect = canvasEl.parentElement.getBoundingClientRect();
    width = Math.max(260, rect.width);
    height = Math.max(240, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setAnalysis(newAnalysis) {
    analysis = newAnalysis;
  }

  function setLang(newLang) {
    lang = newLang;
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!analysis) return;

    const t = window.I18N[lang];
    const pulse = 0.5 + 0.5 * Math.sin(pulseT * 4);

    // Header bar
    ctx.fillStyle = "#5D422E";
    ctx.font = "800 12px -apple-system, PingFang TC, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.canvasEcsTitle, width / 2, 16);

    if (analysis.isMolten) {
      drawMoltenView(t, pulse);
      return;
    }

    const colW = (width - 36) / 2;
    const leftX = 12;
    const rightX = width / 2 + 6;
    const topY = 34;

    // Column headers
    ctx.font = "800 11.5px -apple-system, PingFang TC, sans-serif";
    ctx.fillStyle = "#2E6295";
    ctx.fillText(t.canvasCations, leftX + colW / 2, topY);
    ctx.fillStyle = "#B34B2D";
    ctx.fillText(t.canvasAnions, rightX + colW / 2, topY);

    // Subtle downward ease arrow between columns
    ctx.strokeStyle = "rgba(140, 106, 74, 0.38)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2, topY + 14);
    ctx.lineTo(width / 2, height - 30);
    ctx.stroke();

    // Arrowhead
    ctx.fillStyle = "rgba(140, 106, 74, 0.55)";
    ctx.beginPath();
    ctx.moveTo(width / 2 - 5, height - 34);
    ctx.lineTo(width / 2 + 5, height - 34);
    ctx.lineTo(width / 2, height - 25);
    ctx.closePath();
    ctx.fill();

    // Draw Cation Ladder (compact subset of key ECS ions so labels stay big & crisp on iPad)
    const cations = [
      { id: "K+", label: "K⁺" },
      { id: "Na+", label: "Na⁺" },
      { id: "Mg2+", label: "Mg²⁺" },
      { id: "Al3+", label: "Al³⁺" },
      { id: "Zn2+", label: "Zn²⁺" },
      { id: "H+", label: "H⁺" },
      { id: "Cu2+", label: "Cu²⁺" },
      { id: "Ag+", label: "Ag⁺" }
    ];

    const startY = topY + 14;
    const catStep = (height - startY - 26) / cations.length;

    cations.forEach((c, idx) => {
      const y = startY + idx * catStep;
      const present = analysis.cationsPresent.includes(c.id);
      const winner = analysis.cathode.winnerIon === c.id;
      drawLadderRung(leftX, y, colW, catStep - 4, c.label, present, winner, "#36689E", "#E3EFFA", t.canvasWinner, pulse);
    });

    // Draw Anion Ladder (with optional Cu metal electrode below OH-!)
    const anions = [
      { id: "SO42-", label: "SO₄²⁻" },
      { id: "NO3-", label: "NO₃⁻" },
      { id: "Cl-", label: "Cl⁻" },
      { id: "Br-", label: "Br⁻" },
      { id: "I-", label: "I⁻" },
      { id: "OH-", label: "OH⁻" }
    ];
    if (analysis.electrode === "copper") {
      anions.push({ id: "Cu(s)", label: "Cu (anode)" });
    }

    const anoStep = (height - startY - 26) / anions.length;
    anions.forEach((a, idx) => {
      const y = startY + idx * anoStep;
      const present = analysis.anionsPresent.includes(a.id) || a.id === "Cu(s)";
      const winner = analysis.anode.winnerIon === a.id;
      let winLabel = t.canvasWinner;
      if (winner && analysis.dominantFactor === "conc") winLabel = t.canvasOverrideConc;
      if (winner && analysis.dominantFactor === "electrode") winLabel = t.canvasOverrideMetal;

      drawLadderRung(rightX, y, colW, anoStep - 4, a.label, present, winner, "#C85A3B", "#FCE5DD", winLabel, pulse);
    });

    // Bottom footer note
    ctx.fillStyle = "#7B5F47";
    ctx.font = "700 10.5px -apple-system, PingFang TC, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.canvasEasier, width / 2, height - 10);
  }

  function drawLadderRung(x, y, w, h, label, present, winner, winColor, softBg, winBadge, pulse) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 7);
    if (winner) {
      ctx.fillStyle = softBg;
      ctx.fill();
      ctx.strokeStyle = winColor;
      ctx.lineWidth = 2 + pulse * 0.8;
      ctx.stroke();
    } else if (present) {
      ctx.fillStyle = "#FFFDF9";
      ctx.fill();
      ctx.strokeStyle = "#C9AF90";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(246, 236, 222, 0.5)";
      ctx.fill();
    }

    ctx.fillStyle = winner ? winColor : present ? "#352418" : "#A79380";
    ctx.font = `${winner ? "800" : present ? "700" : "600"} 11.5px -apple-system, PingFang TC, sans-serif`;
    ctx.textAlign = winner ? "left" : "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, winner ? x + 8 : x + w / 2, y + h / 2 + 0.5);

    if (winner) {
      ctx.fillStyle = winColor;
      ctx.font = "800 9.5px -apple-system, PingFang TC, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(winBadge, x + w - 7, y + h / 2 + 0.5);
    }
    ctx.restore();
  }

  function drawMoltenView(t, pulse) {
    const boxY = 58;
    const boxH = 148;
    roundRect(ctx, 20, boxY, width - 40, boxH, 14);
    ctx.fillStyle = "#FFF1DC";
    ctx.fill();
    ctx.strokeStyle = "#E5B26B";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#8B4A0E";
    ctx.font = "800 12px -apple-system, PingFang TC, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.canvasMoltenOnly, width / 2, boxY + 24);

    // Two big ion cards
    const cy = boxY + 90;
    drawMoltenChip(width * 0.3, cy, "Al³⁺(l)", "#36689E", t.canvasWinner, pulse);
    drawMoltenChip(width * 0.7, cy, "O²⁻(l)", "#C85A3B", t.canvasWinner, pulse);
  }

  function drawMoltenChip(cx, cy, label, col, badge, pulse) {
    ctx.save();
    roundRect(ctx, cx - 56, cy - 32, 112, 64, 12);
    ctx.fillStyle = "#FFFDF9";
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2 + pulse * 0.6;
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = "800 16px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy - 8);

    ctx.font = "800 10.5px -apple-system, PingFang TC, sans-serif";
    ctx.fillText(badge, cx, cy + 16);
    ctx.restore();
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
    pulseT += dt;
    draw();
    requestAnimationFrame(loop);
  }

  const ro = new ResizeObserver(() => resize());
  ro.observe(canvasEl.parentElement);
  resize();
  requestAnimationFrame(loop);

  return { setAnalysis, setLang };
};
