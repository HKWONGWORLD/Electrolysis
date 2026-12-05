// Interactive HTML5 Canvas Electrolytic Cell Simulation
window.CellCanvasController = function (canvasEl, options) {
  const ctx = canvasEl.getContext("2d");
  let width = 640;
  let height = 455;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  let analysis = null;
  let lang = "en";
  let running = true;
  let showIndicator = true;
  let focusMode = "all"; // 'all' | 'cathode' | 'anode'
  let onFocusChange = options && options.onFocusChange ? options.onFocusChange : () => {};

  // Simulation progress state
  let simTime = 0;
  let progress = 0; // 0..1 reaction progress (plating, corrosion, colour fade, gas collection)
  let cathodeGasFill = 0;
  let anodeGasFill = 0;
  let ions = [];
  let bubbles = [];
  let wireElectrons = [];
  let microParticles = [];
  let flashRings = [];

  // Hitboxes for tap/click detection (in CSS px)
  let cathodeRect = { x: 0, y: 0, w: 0, h: 0 };
  let anodeRect = { x: 0, y: 0, w: 0, h: 0 };

  const ION_STYLE = {
    "Na+": { label: "Na⁺", fill: "#E59866", text: "#FFFFFF", r: 14, charge: 1 },
    "H+": { label: "H⁺", fill: "#4A89C8", text: "#FFFFFF", r: 12, charge: 1 },
    "Cu2+": { label: "Cu²⁺", fill: "#2E86C1", text: "#FFFFFF", r: 15, charge: 2 },
    "Ag+": { label: "Ag⁺", fill: "#85929E", text: "#FFFFFF", r: 14, charge: 1 },
    "Al3+": { label: "Al³⁺", fill: "#7F8C8D", text: "#FFFFFF", r: 15, charge: 3 },
    "Cl-": { label: "Cl⁻", fill: "#6FA843", text: "#FFFFFF", r: 15, charge: -1 },
    "OH-": { label: "OH⁻", fill: "#D46A5E", text: "#FFFFFF", r: 14, charge: -1 },
    "SO42-": { label: "SO₄²⁻", fill: "#9B6BB0", text: "#FFFFFF", r: 17, charge: -2 },
    "NO3-": { label: "NO₃⁻", fill: "#B97745", text: "#FFFFFF", r: 16, charge: -1 },
    "O2-": { label: "O²⁻", fill: "#D35400", text: "#FFFFFF", r: 15, charge: -2 }
  };

  function resize() {
    const rect = canvasEl.parentElement.getBoundingClientRect();
    width = Math.max(320, rect.width);
    height = Math.max(360, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedParticles() {
    ions = [];
    bubbles = [];
    flashRings = [];
    microParticles = [];
    if (!analysis) return;

    const beaker = getBeakerMetrics();
    const { cationsPresent, anionsPresent, concentration, electrolyte } = analysis;

    // Seed cations
    cationsPresent.forEach((ionType) => {
      let count = 6;
      if (ionType === "H+" && electrolyte !== "h2so4") count = 5;
      if (ionType === "Na+" || ionType === "Cu2+" || ionType === "Ag+") {
        count = Math.round(4 + (concentration / 100) * 6);
      }
      for (let i = 0; i < count; i++) {
        ions.push(createIon(ionType, beaker));
      }
    });

    // Seed anions (dramatically increase Cl- count with concentration to show crowding!)
    anionsPresent.forEach((ionType) => {
      let count = 6;
      if (ionType === "OH-") count = 5;
      if (ionType === "Cl-") {
        count = Math.round(3 + (concentration / 100) * 14);
      } else if (ionType === "SO42-" || ionType === "NO3-") {
        count = Math.round(4 + (concentration / 100) * 6);
      }
      for (let i = 0; i < count; i++) {
        ions.push(createIon(ionType, beaker));
      }
    });

    // Seed wire electrons
    wireElectrons = [];
    for (let i = 0; i < 16; i++) {
      wireElectrons.push({ t: i / 16 });
    }

    // Seed micro-view particles
    for (let i = 0; i < 6; i++) {
      microParticles.push({ phase: i / 6 });
    }
  }

  function createIon(ionType, beaker) {
    const pad = 26;
    const isCation = ION_STYLE[ionType].charge > 0;
    // Spread cations mostly in left/center and anions in center/right so migration direction is immediately readable
    const minX = isCation ? beaker.catX + 20 : beaker.x + beaker.w * 0.34;
    const maxX = isCation ? beaker.x + beaker.w * 0.66 : beaker.anoX - 20;
    return {
      type: ionType,
      x: minX + Math.random() * Math.max(24, maxX - minX),
      y: beaker.liquidTop + 26 + Math.random() * (beaker.liquidH - 46),
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      wobble: Math.random() * Math.PI * 2
    };
  }

  function getBeakerMetrics() {
    const bw = Math.min(width * 0.76, 450);
    const bh = height * 0.54;
    const bx = (width - bw) / 2;
    const by = height * 0.28;
    const liquidTop = by + bh * 0.16;
    const liquidH = by + bh - liquidTop - 8;
    const catX = bx + bw * 0.25;
    const anoX = bx + bw * 0.75;
    const elecTop = by - 22;
    const elecBottom = by + bh * 0.84;
    return { x: bx, y: by, w: bw, h: bh, liquidTop, liquidH, catX, anoX, elecTop, elecBottom };
  }

  function setAnalysis(newAnalysis, resetSim = false) {
    const prevKey = analysis ? `${analysis.electrolyte}-${analysis.electrode}` : "";
    const nextKey = `${newAnalysis.electrolyte}-${newAnalysis.electrode}`;
    analysis = newAnalysis;
    if (resetSim || prevKey !== nextKey) {
      reset();
    } else {
      // Concentration changed smoothly — re-balance ion pool without wiping gas progress completely
      seedParticles();
    }
  }

  function reset() {
    progress = 0;
    cathodeGasFill = 0;
    anodeGasFill = 0;
    seedParticles();
  }

  function setLang(newLang) {
    lang = newLang;
  }

  function setRunning(isRunning) {
    running = isRunning;
  }

  function setShowIndicator(val) {
    showIndicator = val;
  }

  function setFocusMode(mode) {
    focusMode = mode;
  }

  // Pointer hit-testing for iPad & Mouse
  function handlePointerDown(evt) {
    const rect = canvasEl.getBoundingClientRect();
    const px = evt.clientX - rect.left;
    const py = evt.clientY - rect.top;

    // If micro-view card is open, tapping close or outside closes/switches
    if (focusMode !== "all") {
      // Check if user tapped the opposite electrode or close pill
      if (px >= cathodeRect.x - 16 && px <= cathodeRect.x + cathodeRect.w + 16 && py >= cathodeRect.y - 16 && py <= cathodeRect.y + cathodeRect.h + 16) {
        onFocusChange("cathode");
        return;
      }
      if (px >= anodeRect.x - 16 && px <= anodeRect.x + anodeRect.w + 16 && py >= anodeRect.y - 16 && py <= anodeRect.y + anodeRect.h + 16) {
        onFocusChange("anode");
        return;
      }
      onFocusChange("all");
      return;
    }

    if (px >= cathodeRect.x - 16 && px <= cathodeRect.x + cathodeRect.w + 16 && py >= cathodeRect.y - 24 && py <= cathodeRect.y + cathodeRect.h + 16) {
      onFocusChange("cathode");
    } else if (px >= anodeRect.x - 16 && px <= anodeRect.x + anodeRect.w + 16 && py >= anodeRect.y - 24 && py <= anodeRect.y + anodeRect.h + 16) {
      onFocusChange("anode");
    }
  }

  canvasEl.addEventListener("pointerdown", handlePointerDown);

  function update(dt) {
    if (!analysis || !running) return;
    simTime += dt;

    // Advance slow reaction progress (resets softly or caps at 1)
    progress = Math.min(1, progress + dt * 0.032);

    const beaker = getBeakerMetrics();
    const { cathode, anode, overall } = analysis;

    // Update gas collection fills in stoichiometric ratio!
    const gasCatRatio = overall.gasRatio.cathode;
    const gasAnoRatio = overall.gasRatio.anode;
    const maxGasUnit = Math.max(1, gasCatRatio, gasAnoRatio);
    if (gasCatRatio > 0) {
      cathodeGasFill = Math.min(0.86, cathodeGasFill + dt * 0.042 * (gasCatRatio / maxGasUnit));
    }
    if (gasAnoRatio > 0) {
      anodeGasFill = Math.min(0.86, anodeGasFill + dt * 0.042 * (gasAnoRatio / maxGasUnit));
    }
    // Loop gas tubes gracefully once full so continuous learning remains lively
    if ((gasCatRatio > 0 && cathodeGasFill >= 0.855) || (gasAnoRatio > 0 && anodeGasFill >= 0.855)) {
      if (cathodeGasFill >= 0.855 || gasCatRatio === 0) {
        if (anodeGasFill >= 0.855 || gasAnoRatio === 0) {
          cathodeGasFill = 0.08;
          anodeGasFill = 0.08;
        }
      }
    }

    // Update wire electrons (from battery (-) -> cathode, and anode -> battery (+))
    wireElectrons.forEach((e) => {
      e.t = (e.t + dt * 0.24) % 1;
    });

    // Update micro-view particles
    microParticles.forEach((m) => {
      m.phase = (m.phase + dt * 0.42) % 1;
    });

    // Update ions migrating
    ions.forEach((ion) => {
      const style = ION_STYLE[ion.type];
      const isCation = style.charge > 0;
      const isWinner = isCation ? ion.type === cathode.winnerIon : ion.type === anode.winnerIon;
      const targetX = isCation ? beaker.catX : beaker.anoX;
      const dx = targetX - ion.x;

      ion.wobble += dt * 2.5;
      const speed = isWinner ? 42 : 22;

      if (Math.abs(dx) > 16) {
        ion.x += Math.sign(dx) * speed * dt;
      } else if (!isWinner) {
        // Spectator ion hovers/drifts back slightly so it visibly does NOT discharge
        ion.x += Math.sin(ion.wobble) * 14 * dt;
      }

      ion.y += Math.sin(ion.wobble * 0.8) * 14 * dt;
      ion.y = Math.max(beaker.liquidTop + 18, Math.min(beaker.liquidTop + beaker.liquidH - 18, ion.y));
      ion.x = Math.max(beaker.x + 22, Math.min(beaker.x + beaker.w - 22, ion.x));

      // Discharge event when winner ion reaches its electrode!
      const hitDist = Math.abs(ion.x - targetX);
      if (isWinner && hitDist <= 18 && ion.y >= beaker.liquidTop + 14 && ion.y <= beaker.elecBottom) {
        flashRings.push({ x: targetX, y: ion.y, r: 6, alpha: 0.9, color: isCation ? "#3A86C8" : "#D96B43" });

        // Spawn bubble if electrode emits gas
        const sideData = isCation ? cathode : anode;
        if (sideData.productType === "gas") {
          bubbles.push({
            x: targetX + (Math.random() - 0.5) * 14,
            y: ion.y,
            r: 4 + Math.random() * 3.5,
            vy: 48 + Math.random() * 24,
            color: sideData.gasColor || "rgba(255,255,255,0.88)"
          });
        }

        // Respawn ion into bulk solution (or from anode if copper dissolves)
        if (!isCation && anode.productType === "dissolve") {
          ion.x = beaker.x + 28 + Math.random() * (beaker.w - 56);
        } else {
          ion.x = beaker.x + beaker.w * 0.35 + Math.random() * (beaker.w * 0.3);
        }
        ion.y = beaker.liquidTop + 26 + Math.random() * (beaker.liquidH - 48);
      }
    });

    // Soft ion-ion separation so particles don't clump directly on top of each other
    for (let i = 0; i < ions.length; i++) {
      for (let j = i + 1; j < ions.length; j++) {
        const a = ions[i];
        const b = ions[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = 28;
        if (distSq > 0.1 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const push = ((minDist - dist) / minDist) * 28 * dt;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }

    // If copper anode dissolves, occasionally spawn a Cu2+ drifting off the anode!
    if (anode.productType === "dissolve" && Math.random() < dt * 2.2) {
      flashRings.push({
        x: beaker.anoX,
        y: beaker.liquidTop + 30 + Math.random() * (beaker.elecBottom - beaker.liquidTop - 40),
        r: 5,
        alpha: 0.75,
        color: "#2E86C1"
      });
    }

    // Update rising gas bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(simTime * 6 + i) * 0.35;
      if (b.y < beaker.liquidTop + 4) {
        bubbles.splice(i, 1);
      }
    }

    // Update flash rings
    for (let i = flashRings.length - 1; i >= 0; i--) {
      const f = flashRings[i];
      f.r += dt * 36;
      f.alpha -= dt * 1.9;
      if (f.alpha <= 0) flashRings.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!analysis) return;

    const t = window.I18N[lang];
    const beaker = getBeakerMetrics();

    // Subtle warm lab table surface
    ctx.fillStyle = "#F5DFC4";
    ctx.fillRect(0, beaker.y + beaker.h + 4, width, height - (beaker.y + beaker.h + 4));
    ctx.strokeStyle = "#DFC19E";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, beaker.y + beaker.h + 4);
    ctx.lineTo(width, beaker.y + beaker.h + 4);
    ctx.stroke();

    // 1. Draw DC Battery & Wires
    drawBatteryAndWires(beaker, t);

    // 2. Draw Beaker & Electrolyte Solution (with dynamic colour + indicator halos)
    drawBeakerAndSolution(beaker);

    // 3. Draw Electrodes (with plating / corrosion)
    drawElectrodes(beaker, t);

    // 4. Draw Inverted Gas Collection Tubes (if gases are produced)
    drawGasTubes(beaker, t);

    // 5. Draw Ions, Bubbles, and Reaction Rings
    drawIonsAndBubbles();

    // 6. Draw Molten Al pool if Al2O3
    if (analysis.electrolyte === "al2o3") {
      drawMoltenPool(beaker);
    }

    // 7. Draw Tap Hint or Micro-View Zoom Overlay
    if (focusMode === "cathode" || focusMode === "anode") {
      drawMicroZoomOverlay(t);
    } else {
      ctx.fillStyle = "rgba(92, 66, 44, 0.72)";
      ctx.font = "600 12px -apple-system, BlinkMacSystemFont, PingFang TC, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(t.canvasTapTip, width / 2, height - 10);
    }
  }

  function drawBatteryAndWires(beaker, t) {
    const batW = 104;
    const batH = 42;
    const batX = width / 2 - batW / 2;
    const batY = 16;

    // Wires path: Left terminal -> Cathode top; Anode top -> Right terminal
    const leftTermX = batX + 13;
    const rightTermX = batX + batW - 13;
    const termY = batY + batH / 2;
    const catTopY = beaker.elecTop;
    const anoTopY = beaker.elecTop;

    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Left wire (negative)
    ctx.strokeStyle = "#3A6EA5";
    ctx.beginPath();
    ctx.moveTo(leftTermX, termY);
    ctx.lineTo(beaker.catX, termY);
    ctx.lineTo(beaker.catX, catTopY);
    ctx.stroke();

    // Right wire (positive)
    ctx.strokeStyle = "#C85A3B";
    ctx.beginPath();
    ctx.moveTo(beaker.anoX, anoTopY);
    ctx.lineTo(beaker.anoX, termY);
    ctx.lineTo(rightTermX, termY);
    ctx.stroke();

    // Flowing golden electrons on wires!
    // Left half: battery (-) -> cathode
    // Right half: anode -> battery (+)
    wireElectrons.forEach((e, idx) => {
      const isLeft = idx % 2 === 0;
      const p = e.t;
      let ex, ey;
      if (isLeft) {
        const horizLen = Math.abs(leftTermX - beaker.catX);
        const vertLen = Math.abs(catTopY - termY);
        const total = horizLen + vertLen;
        const d = p * total;
        if (d < horizLen) {
          ex = leftTermX - d;
          ey = termY;
        } else {
          ex = beaker.catX;
          ey = termY + (d - horizLen);
        }
      } else {
        const vertLen = Math.abs(anoTopY - termY);
        const horizLen = Math.abs(rightTermX - beaker.anoX);
        const total = vertLen + horizLen;
        const d = p * total;
        if (d < vertLen) {
          ex = beaker.anoX;
          ey = anoTopY - d;
        } else {
          ex = beaker.anoX - (d - vertLen);
          ey = termY;
        }
      }
      ctx.beginPath();
      ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFCF56";
      ctx.fill();
      ctx.strokeStyle = "#9A5B0C";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // Battery body
    roundRect(ctx, batX, batY, batW, batH, 11);
    const batGrad = ctx.createLinearGradient(batX, batY, batX, batY + batH);
    batGrad.addColorStop(0, "#FFF7EA");
    batGrad.addColorStop(1, "#F2DEC0");
    ctx.fillStyle = batGrad;
    ctx.fill();
    ctx.strokeStyle = "#C9A679";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Terminal badges
    ctx.fillStyle = "#3A6EA5";
    ctx.beginPath();
    ctx.arc(leftTermX, termY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("−", leftTermX, termY + 0.5);

    ctx.fillStyle = "#C85A3B";
    ctx.beginPath();
    ctx.arc(rightTermX, termY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("+", rightTermX, termY + 0.5);

    ctx.fillStyle = "#4A3321";
    ctx.font = "800 11px -apple-system, PingFang TC, sans-serif";
    ctx.fillText(t.canvasBattery, width / 2, termY);

    // Electron direction labels centered cleanly outside the battery body
    ctx.fillStyle = "#7D5416";
    ctx.font = "700 11px -apple-system, PingFang TC, sans-serif";
    const leftSpan = batX - beaker.catX;
    const rightSpan = beaker.anoX - (batX + batW);
    if (leftSpan > 36) {
      ctx.fillText(`← ${t.canvasElectronsWire}`, (batX + beaker.catX) / 2, termY - 14);
    }
    if (rightSpan > 36) {
      ctx.fillText(`← ${t.canvasElectronsWire}`, (batX + batW + beaker.anoX) / 2, termY - 14);
    }
  }

  function drawBeakerAndSolution(beaker) {
    const { x, y, w, h, liquidTop, liquidH } = beaker;
    const { solutionBaseColor, solutionEvolution } = analysis;

    // Solution color dynamically shifting with progress
    let r = solutionBaseColor.r;
    let g = solutionBaseColor.g;
    let b = solutionBaseColor.b;
    let a = solutionBaseColor.a;

    if (solutionEvolution.fadesBlue) {
      a = Math.max(0.18, a * (1 - progress * 0.72));
    } else if (solutionEvolution.turnsBlue) {
      const mix = progress * 0.85;
      r = Math.round(r * (1 - mix) + 95 * mix);
      g = Math.round(g * (1 - mix) + 175 * mix);
      b = Math.round(b * (1 - mix) + 235 * mix);
      a = Math.min(0.65, a + progress * 0.28);
    }

    // Liquid fill
    ctx.save();
    roundRect(ctx, x + 4, liquidTop, w - 8, liquidH + 2, 12);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
    ctx.fill();

    // Optional pH / Universal Indicator Halos near electrodes
    if (showIndicator) {
      if (solutionEvolution.cathodeHalo === "alkaline") {
        const grad = ctx.createRadialGradient(beaker.catX, liquidTop + liquidH * 0.55, 6, beaker.catX, liquidTop + liquidH * 0.55, 72);
        grad.addColorStop(0, "rgba(116, 92, 189, 0.34)");
        grad.addColorStop(1, "rgba(116, 92, 189, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x + 6, liquidTop, w / 2, liquidH);
      }
      if (solutionEvolution.anodeHalo === "acidic") {
        const grad = ctx.createRadialGradient(beaker.anoX, liquidTop + liquidH * 0.55, 6, beaker.anoX, liquidTop + liquidH * 0.55, 72);
        grad.addColorStop(0, "rgba(229, 98, 92, 0.30)");
        grad.addColorStop(1, "rgba(229, 98, 92, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x + w / 2, liquidTop, w / 2 - 6, liquidH);
      } else if (solutionEvolution.anodeHalo === "bleach") {
        const grad = ctx.createRadialGradient(beaker.anoX, liquidTop + liquidH * 0.55, 6, beaker.anoX, liquidTop + liquidH * 0.55, 65);
        grad.addColorStop(0, "rgba(232, 245, 190, 0.45)");
        grad.addColorStop(1, "rgba(232, 245, 190, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x + w / 2, liquidTop, w / 2 - 6, liquidH);
      } else if (solutionEvolution.anodeHalo === "blueCu") {
        const grad = ctx.createRadialGradient(beaker.anoX, liquidTop + liquidH * 0.55, 6, beaker.anoX, liquidTop + liquidH * 0.55, 72);
        grad.addColorStop(0, "rgba(46, 134, 193, 0.35)");
        grad.addColorStop(1, "rgba(46, 134, 193, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x + w / 2, liquidTop, w / 2 - 6, liquidH);
      }
    }

    // Subtle meniscus shimmer
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, liquidTop + 2);
    ctx.lineTo(x + w - 12, liquidTop + 2);
    ctx.stroke();
    ctx.restore();

    // Beaker glass walls
    ctx.strokeStyle = "#A98967";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x, y + 8);
    ctx.lineTo(x, y + h - 14);
    ctx.quadraticCurveTo(x, y + h, x + 14, y + h);
    ctx.lineTo(x + w - 14, y + h);
    ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - 14);
    ctx.lineTo(x + w, y + 8);
    ctx.lineTo(x + w + 6, y);
    ctx.stroke();
  }

  function drawElectrodes(beaker, t) {
    const baseW = 24;
    const elecH = beaker.elecBottom - beaker.elecTop;
    const isCopper = analysis.electrode === "copper";

    // Cathode grows slightly if metal plating occurs
    const platingGrow = analysis.cathode.productType === "plating" ? progress * 7 : 0;
    const catW = baseW + platingGrow;
    const catX = beaker.catX - catW / 2;

    // Anode shrinks if copper dissolves
    const anoShrink = analysis.anode.productType === "dissolve" ? progress * 7 : 0;
    const anoW = Math.max(12, baseW - anoShrink);
    const anoX = beaker.anoX - anoW / 2;

    cathodeRect = { x: catX, y: beaker.elecTop, w: catW, h: elecH };
    anodeRect = { x: anoX, y: beaker.elecTop, w: anoW, h: elecH };

    // Draw Cathode base rod
    roundRect(ctx, beaker.catX - baseW / 2, beaker.elecTop, baseW, elecH, 6);
    ctx.fillStyle = isCopper ? "#C97548" : "#4E545C";
    ctx.fill();
    ctx.strokeStyle = focusMode === "cathode" ? "#3A6EA5" : "#2D3136";
    ctx.lineWidth = focusMode === "cathode" ? 3 : 1.5;
    ctx.stroke();

    // Draw Plating coat below liquid line
    if (platingGrow > 0.3) {
      const coatTop = beaker.liquidTop + 4;
      const coatH = beaker.elecBottom - coatTop;
      roundRect(ctx, catX, coatTop, catW, coatH, 5);
      ctx.fillStyle = analysis.cathode.depositColor;
      ctx.fill();
      ctx.strokeStyle = "rgba(60, 40, 20, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Draw Anode rod (submerged part narrows if dissolving)
    if (anoShrink > 0.3) {
      // Upper un-submerged neck
      roundRect(ctx, beaker.anoX - baseW / 2, beaker.elecTop, baseW, beaker.liquidTop - beaker.elecTop + 6, 6);
      ctx.fillStyle = "#C97548";
      ctx.fill();
      // Narrowed submerged section
      roundRect(ctx, anoX, beaker.liquidTop + 4, anoW, beaker.elecBottom - beaker.liquidTop - 4, 5);
      ctx.fillStyle = "#B86337";
      ctx.fill();
      ctx.strokeStyle = focusMode === "anode" ? "#C85A3B" : "#6E3519";
      ctx.lineWidth = focusMode === "anode" ? 3 : 1.5;
      ctx.stroke();
    } else {
      roundRect(ctx, anoX, beaker.elecTop, anoW, elecH, 6);
      ctx.fillStyle = isCopper ? "#C97548" : "#4E545C";
      ctx.fill();
      ctx.strokeStyle = focusMode === "anode" ? "#C85A3B" : "#2D3136";
      ctx.lineWidth = focusMode === "anode" ? 3 : 1.5;
      ctx.stroke();
    }

    // Electrode labels & mass badges
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Cathode pill
    drawBadge(beaker.catX, beaker.y + beaker.h + 24, t.canvasCathode, "#E3EFFA", "#27588A", "#9DC2E6");
    if (analysis.cathode.productType === "plating") {
      drawSmallTag(beaker.catX, beaker.elecBottom + 14, t.canvasMassGain, "#2C8A7B");
    }

    // Anode pill
    drawBadge(beaker.anoX, beaker.y + beaker.h + 24, t.canvasAnode, "#FCE5DD", "#9C3B1F", "#EEB7A5");
    if (analysis.anode.productType === "dissolve") {
      drawSmallTag(beaker.anoX, beaker.elecBottom + 14, t.canvasMassLoss, "#C85A3B");
    }
  }

  function drawGasTubes(beaker, t) {
    const { gasRatio } = analysis.overall;
    const tubeW = 36;
    const tubeH = 66;

    if (gasRatio.cathode > 0) {
      drawSingleTube(beaker.catX, beaker.liquidTop + 14, tubeW, tubeH, cathodeGasFill, analysis.cathode.gasFormula, gasRatio.cathode);
    }
    if (gasRatio.anode > 0) {
      drawSingleTube(beaker.anoX, beaker.liquidTop + 14, tubeW, tubeH, anodeGasFill, analysis.anode.gasFormula, gasRatio.anode);
    }

    // If both produce gas, show ratio badge between tubes
    if (gasRatio.cathode > 0 && gasRatio.anode > 0) {
      const ratioText = `${t.canvasTubeRatio}: ${analysis.cathode.gasFormula} ${gasRatio.cathode} : ${gasRatio.anode} ${analysis.anode.gasFormula}`;
      drawBadge(width / 2, beaker.y - 6, ratioText, "#FFF4DD", "#7C450B", "#E8C38E");
    }
  }

  function drawSingleTube(cx, bottomY, w, h, fillFrac, gasLabel, ratioNum) {
    const x = cx - w / 2;
    const topY = bottomY - h;

    ctx.save();
    // Tube glass outline (inverted test tube)
    ctx.beginPath();
    ctx.moveTo(x, bottomY);
    ctx.lineTo(x, topY + 12);
    ctx.arc(cx, topY + 12, w / 2, Math.PI, 0, false);
    ctx.lineTo(x + w, bottomY);
    ctx.strokeStyle = "rgba(130, 102, 74, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Gas pocket at top of inverted tube
    const gasH = Math.max(8, h * fillFrac);
    ctx.clip();
    ctx.fillStyle = gasLabel === "Cl₂" ? "rgba(210, 232, 130, 0.65)" : "rgba(255, 252, 246, 0.85)";
    ctx.fillRect(x, topY, w, gasH);

    // Gas label inside pocket
    if (gasH > 20) {
      ctx.fillStyle = "#4A3321";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(gasLabel, cx, topY + gasH * 0.55);
    }
    ctx.restore();
  }

  function drawIonsAndBubbles() {
    // Rising gas bubbles
    bubbles.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(120, 140, 155, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Reaction flash rings
    flashRings.forEach((f) => {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.strokeStyle = f.color;
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Ions
    ions.forEach((ion) => {
      const st = ION_STYLE[ion.type];
      const isWinner = st.charge > 0 ? ion.type === analysis.cathode.winnerIon : ion.type === analysis.anode.winnerIon;

      ctx.save();
      ctx.beginPath();
      ctx.arc(ion.x, ion.y, st.r, 0, Math.PI * 2);
      ctx.fillStyle = st.fill;
      ctx.fill();

      // Highlight halo for discharging ions
      if (isWinner) {
        ctx.strokeStyle = "#FFF7CC";
        ctx.lineWidth = 2.5;
      } else {
        ctx.strokeStyle = "rgba(53, 36, 24, 0.25)";
        ctx.lineWidth = 1.2;
      }
      ctx.stroke();

      ctx.fillStyle = st.text;
      ctx.font = `800 ${st.label.length > 3 ? 9.5 : 11}px -apple-system, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.label, ion.x, ion.y + 0.5);
      ctx.restore();
    });
  }

  function drawMoltenPool(beaker) {
    const poolH = 14;
    const poolY = beaker.y + beaker.h - poolH - 2;
    ctx.save();
    roundRect(ctx, beaker.x + 8, poolY, beaker.w - 16, poolH, 7);
    ctx.fillStyle = "#D4DCE4";
    ctx.fill();
    ctx.strokeStyle = "#8C98A4";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#3E4A56";
    ctx.font = "800 10.5px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Al(l)", width / 2, poolY + poolH / 2);
    ctx.restore();
  }

  function drawMicroZoomOverlay(t) {
    const isCathode = focusMode === "cathode";
    const cardW = Math.min(340, width - 28);
    const cardH = 195;
    const cx = isCathode ? Math.min(width - cardW - 14, Math.max(14, width * 0.52)) : 14;
    const cy = 74;

    ctx.save();
    // Soft translucent card
    roundRect(ctx, cx, cy, cardW, cardH, 16);
    ctx.fillStyle = "rgba(255, 251, 244, 0.96)";
    ctx.fill();
    ctx.strokeStyle = isCathode ? "#3A6EA5" : "#C85A3B";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Header
    ctx.fillStyle = isCathode ? "#27588A" : "#9C3B1F";
    ctx.font = "800 13px -apple-system, PingFang TC, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(isCathode ? t.canvasZoomCathode : t.canvasZoomAnode, cx + 14, cy + 12);

    const data = isCathode ? analysis.cathode : analysis.anode;
    ctx.fillStyle = "#5D4533";
    ctx.font = "700 12px -apple-system, PingFang TC, sans-serif";
    ctx.fillText(isCathode ? t.canvasReduction : t.canvasOxidation, cx + 14, cy + 32);

    // Animated micro diagram inside box
    const boxX = cx + 14;
    const boxY = cy + 54;
    const boxW = cardW - 28;
    const boxH = 92;
    roundRect(ctx, boxX, boxY, boxW, boxH, 12);
    ctx.fillStyle = "#FFF4E3";
    ctx.fill();

    // Electrode slab inside micro-view
    const slabW = 46;
    const slabX = isCathode ? boxX : boxX + boxW - slabW;
    roundRect(ctx, slabX, boxY, slabW, boxH, 10);
    ctx.fillStyle = analysis.electrode === "copper" ? "#C97548" : "#4E545C";
    ctx.fill();

    // Animated particle exchange
    microParticles.forEach((mp, idx) => {
      const p = mp.phase;
      if (isCathode) {
        // Ion approaches electrode from right, electron arrives from left slab, product forms at boundary
        const startX = boxX + boxW - 34;
        const hitX = boxX + slabW + 22;
        const px = p < 0.55 ? startX - (p / 0.55) * (startX - hitX) : hitX;
        const py = boxY + 26 + (idx % 2) * 34;
        const label = p < 0.55 ? data.microParticles.inIon : data.microParticles.outSpecies;
        const col = p < 0.55 ? "#3A86C8" : "#2C8A7B";

        // Electron shooting out of slab
        if (p > 0.3 && p < 0.65) {
          const ex = boxX + slabW * 0.5 + ((p - 0.3) / 0.35) * 28;
          ctx.beginPath();
          ctx.arc(ex, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#FFCF56";
          ctx.fill();
          ctx.fillStyle = "#5A3800";
          ctx.font = "800 8.5px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("e⁻", ex, py);
        }

        ctx.beginPath();
        ctx.arc(px, py, 15, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 10.5px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, px, py);
      } else {
        // Anode: ion/atom reaches right slab, releases e- into slab, product drifts left
        const hitX = boxX + boxW - slabW - 22;
        const startX = boxX + 34;
        const px = data.productType === "dissolve"
          ? hitX - p * (hitX - startX)
          : p < 0.55 ? startX + (p / 0.55) * (hitX - startX) : hitX;
        const py = boxY + 26 + (idx % 2) * 34;
        const label = p < 0.55 ? data.microParticles.inIon : data.microParticles.outSpecies;
        const col = p < 0.55 ? "#D46A5E" : "#2E86C1";

        if (p > 0.45 && p < 0.85) {
          const ex = hitX + 12 + ((p - 0.45) / 0.4) * 28;
          ctx.beginPath();
          ctx.arc(ex, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#FFCF56";
          ctx.fill();
          ctx.fillStyle = "#5A3800";
          ctx.font = "800 8.5px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("e⁻", ex, py);
        }

        ctx.beginPath();
        ctx.arc(px, py, 15, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 10.5px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, px, py);
      }
    });

    // Bottom equation inside micro card
    ctx.fillStyle = "#352418";
    ctx.font = "800 12.5px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(data.eq, cx + cardW / 2, cy + cardH - 22);
    ctx.restore();
  }

  function drawBadge(x, y, text, bg, fg, border) {
    ctx.save();
    ctx.font = "800 11.5px -apple-system, PingFang TC, sans-serif";
    const tw = ctx.measureText(text).width + 20;
    roundRect(ctx, x - tw / 2, y - 13, tw, 26, 13);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawSmallTag(x, y, text, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = "800 11px -apple-system, PingFang TC, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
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

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  const ro = new ResizeObserver(() => resize());
  ro.observe(canvasEl.parentElement);
  resize();
  requestAnimationFrame(loop);

  return {
    setAnalysis,
    setLang,
    setRunning,
    setShowIndicator,
    setFocusMode,
    reset
  };
};
