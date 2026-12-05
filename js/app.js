(function () {
  const { PRESETS, BALANCE_SCENARIOS, QUIZ_QUESTIONS, analyzeCell } = window.ChemistryModel;

  const state = {
    lang: "en",
    mode: "lab", // 'lab' | 'balance' | 'quiz'
    electrolyte: "nacl",
    concentration: 15,
    electrode: "inert",
    running: true,
    showIndicator: true,
    focusMode: "all",
    activePresetId: "dilute_nacl",

    // Balance workbench state
    balanceIdx: 0,
    catMult: 1,
    anoMult: 1,

    // Quiz state
    quizIdx: 0,
    quizSelected: null,
    quizHintShown: false
  };

  // DOM References
  const langBtns = document.querySelectorAll(".lang-btn");
  const modeTabs = document.querySelectorAll(".mode-tab");
  const viewPanels = {
    lab: document.getElementById("view-lab"),
    balance: document.getElementById("view-balance"),
    quiz: document.getElementById("view-quiz")
  };

  const encouragementText = document.getElementById("encouragementText");
  const presetChipsEl = document.getElementById("presetChips");
  const electrolyteSelect = document.getElementById("electrolyteSelect");
  const electrodeBtns = document.querySelectorAll("#electrodeToggle .seg-btn");
  const concSlider = document.getElementById("concSlider");
  const concReadout = document.getElementById("concReadout");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const playPauseIcon = document.getElementById("playPauseIcon");
  const playPauseLabel = document.getElementById("playPauseLabel");
  const resetCellBtn = document.getElementById("resetCellBtn");
  const indicatorToggleBtn = document.getElementById("indicatorToggleBtn");
  const inspectPills = document.querySelectorAll("#inspectPills .inspect-pill");
  const jumpToBalanceBtn = document.getElementById("jumpToBalanceBtn");

  // Equation & reason outputs
  const activeRuleBadge = document.getElementById("activeRuleBadge");
  const dominantFactorTag = document.getElementById("dominantFactorTag");
  const cathodeEqText = document.getElementById("cathodeEqText");
  const cathodeObsText = document.getElementById("cathodeObsText");
  const anodeEqText = document.getElementById("anodeEqText");
  const anodeObsText = document.getElementById("anodeObsText");
  const overallEqText = document.getElementById("overallEqText");
  const overallObsText = document.getElementById("overallObsText");
  const reasonNarrative = document.getElementById("reasonNarrative");
  const factorPills = document.querySelectorAll("#factorCards .factor-pill");
  const ecsSummaryText = document.getElementById("ecsSummaryText");
  const concSummaryText = document.getElementById("concSummaryText");
  const electrodeSummaryText = document.getElementById("electrodeSummaryText");

  // Balance DOM
  const balancePresetsEl = document.getElementById("balancePresets");
  const balanceScenarioTitle = document.getElementById("balanceScenarioTitle");
  const balanceStatusBadge = document.getElementById("balanceStatusBadge");
  const balanceStatusIcon = document.getElementById("balanceStatusIcon");
  const balanceStatusText = document.getElementById("balanceStatusText");
  const cathodeEBadge = document.getElementById("cathodeEBadge");
  const anodeEBadge = document.getElementById("anodeEBadge");
  const cathodeMultDisplay = document.getElementById("cathodeMultDisplay");
  const anodeMultDisplay = document.getElementById("anodeMultDisplay");
  const balCathodeEq = document.getElementById("balCathodeEq");
  const balAnodeEq = document.getElementById("balAnodeEq");
  const cathodeStepperVal = document.getElementById("cathodeStepperVal");
  const anodeStepperVal = document.getElementById("anodeStepperVal");
  const scaledMathText = document.getElementById("scaledMathText");
  const combinedMathText = document.getElementById("combinedMathText");
  const finalBalancedText = document.getElementById("finalBalancedText");
  const finalRatioText = document.getElementById("finalRatioText");

  // Quiz DOM
  const quizProgressBadge = document.getElementById("quizProgressBadge");
  const quizTopicTag = document.getElementById("quizTopicTag");
  const quizQuestionText = document.getElementById("quizQuestionText");
  const quizOptionsEl = document.getElementById("quizOptions");
  const quizFeedbackEl = document.getElementById("quizFeedback");
  const quizHintBtn = document.getElementById("quizHintBtn");
  const quizPrevBtn = document.getElementById("quizPrevBtn");
  const quizNextBtn = document.getElementById("quizNextBtn");

  // Canvas Controllers
  const cellCanvasCtrl = window.CellCanvasController(document.getElementById("cellCanvas"), {
    onFocusChange: (mode) => {
      state.focusMode = mode;
      cellCanvasCtrl.setFocusMode(mode);
      syncInspectPills();
    }
  });
  const ecsCanvasCtrl = window.EcsCanvasController(document.getElementById("ecsCanvas"));
  const balanceCanvasCtrl = window.BalanceCanvasController(document.getElementById("balanceCanvas"));

  // Helper: Apply i18n text across data-i18n nodes
  function applyI18n() {
    const dict = window.I18N[state.lang];
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "en";
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    playPauseLabel.textContent = state.running ? dict.pauseBtn : dict.playBtn;
    cellCanvasCtrl.setLang(state.lang);
    ecsCanvasCtrl.setLang(state.lang);
  }

  function renderPresetChips() {
    presetChipsEl.innerHTML = "";
    PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "preset-chip" + (state.activePresetId === p.id ? " active" : "");
      btn.textContent = p.label[state.lang];
      btn.addEventListener("click", () => {
        state.activePresetId = p.id;
        state.electrolyte = p.electrolyte;
        state.concentration = p.concentration;
        state.electrode = p.electrode;
        electrolyteSelect.value = p.electrolyte;
        concSlider.value = p.concentration;
        syncElectrodeButtons();
        renderPresetChips();
        updateLab(true);
      });
      presetChipsEl.appendChild(btn);
    });
  }

  function syncElectrodeButtons() {
    const isMolten = state.electrolyte === "al2o3";
    electrodeBtns.forEach((btn) => {
      const val = btn.dataset.electrode;
      if (isMolten) {
        btn.disabled = val === "copper";
        btn.classList.toggle("active", val === "inert");
      } else {
        btn.disabled = false;
        btn.classList.toggle("active", val === state.electrode);
      }
    });
  }

  function syncInspectPills() {
    inspectPills.forEach((p) => {
      p.classList.toggle("active", p.dataset.focus === state.focusMode);
    });
  }

  function updateLab(resetSim = false) {
    const t = window.I18N[state.lang];
    const analysis = analyzeCell({
      electrolyte: state.electrolyte,
      concentration: state.concentration,
      electrode: state.electrode
    });

    // Concentration slider UI
    if (analysis.isMolten) {
      concSlider.disabled = true;
      concReadout.textContent = t.moltenNote;
    } else {
      concSlider.disabled = false;
      const tier = analysis.concentration >= 60 ? t.concLabel : analysis.concentration >= 35 ? t.moderateLabel : t.diluteLabel;
      concReadout.textContent = `${tier} (${analysis.molarity} M)`;
    }

    // Equations & observations
    cathodeEqText.textContent = analysis.cathode.eq;
    cathodeObsText.textContent = analysis.cathode.obs[state.lang];
    anodeEqText.textContent = analysis.anode.eq;
    anodeObsText.textContent = analysis.anode.obs[state.lang];
    overallEqText.textContent = analysis.overall.eq;
    overallObsText.textContent = analysis.overall.ratio[state.lang];

    // Dominant factor badges & pills
    const factorLabelMap = {
      ecs: state.lang === "zh" ? "電化學序主導" : "Electrochemical Series",
      conc: state.lang === "zh" ? "濃度效應逆轉" : "Concentration Override",
      electrode: state.lang === "zh" ? "活性金屬電極" : "Active Metal Electrode",
      molten: state.lang === "zh" ? "熔融態直接放電" : "Molten State"
    };
    activeRuleBadge.textContent = factorLabelMap[analysis.dominantFactor];
    dominantFactorTag.textContent = factorLabelMap[analysis.dominantFactor];

    factorPills.forEach((pill) => {
      pill.classList.toggle("is-dominant", pill.dataset.factor === analysis.dominantFactor);
    });

    // Factor dynamic summary sentences
    if (state.lang === "zh") {
      ecsSummaryText.textContent = `陰極由 ${analysis.cathode.winnerIon.replace("+", "⁺").replace("2", "²").replace("3", "³")} 勝出。`;
      concSummaryText.textContent =
        analysis.electrolyte === "nacl"
          ? analysis.isConcentrated
            ? "高濃度 Cl⁻ 包圍陽極，成功取代 OH⁻ 放電！"
            : "低濃度時 Cl⁻ 數量不足，仍由 OH⁻ 放電。"
          : "SO₄²⁻ 與 NO₃⁻ 在水溶液中不因濃度而放電。";
      electrodeSummaryText.textContent =
        analysis.electrode === "copper"
          ? "銅陽極親自氧化溶解（Cu → Cu²⁺ + 2e⁻）！"
          : "石墨屬於惰性電極，本身不參與反應。";
    } else {
      ecsSummaryText.textContent = `At cathode, ${analysis.cathode.winnerIon.replace("+", "⁺").replace("2", "²").replace("3", "³")} discharges more easily.`;
      concSummaryText.textContent =
        analysis.electrolyte === "nacl"
          ? analysis.isConcentrated
            ? "High [Cl⁻] crowds the anode and overrides OH⁻!"
            : "At low [Cl⁻], OH⁻ stays the winner by ECS."
          : "SO₄²⁻ and NO₃⁻ never discharge even when concentrated.";
      electrodeSummaryText.textContent =
        analysis.electrode === "copper"
          ? "Copper anode oxidizes itself (Cu → Cu²⁺ + 2e⁻)!"
          : "Graphite is inert and does not react itself.";
    }

    // Narrative & Solution evolution
    const evoNote = analysis.solutionEvolution.note ? `<p><strong>${state.lang === "zh" ? "溶液變化：" : "Solution change:"}</strong> ${analysis.solutionEvolution.note[state.lang]}</p>` : "";
    reasonNarrative.innerHTML = analysis.narrative[state.lang].map((p) => `<p>${p}</p>`).join("") + evoNote;

    // Encouraging banner
    if (state.mode === "lab") {
      if (analysis.dominantFactor === "conc") encouragementText.textContent = t.encouragements.concWin;
      else if (analysis.dominantFactor === "electrode") encouragementText.textContent = t.encouragements.copperWin;
      else if (analysis.dominantFactor === "molten") encouragementText.textContent = t.encouragements.moltenWin;
      else encouragementText.textContent = t.encouragements.ecsWin;
    }

    cellCanvasCtrl.setAnalysis(analysis, resetSim);
    ecsCanvasCtrl.setAnalysis(analysis);
  }

  // MODE 2: BALANCE ELECTROLYSIS LOGIC
  function renderBalancePresets() {
    balancePresetsEl.innerHTML = "";
    BALANCE_SCENARIOS.forEach((sc, idx) => {
      const btn = document.createElement("button");
      btn.className = "bal-preset-btn" + (state.balanceIdx === idx ? " active" : "");
      btn.innerHTML = `<span class="bal-preset-name">${sc.title[state.lang]}</span><span class="bal-preset-sub">${sc.subtitle[state.lang]}</span>`;
      btn.addEventListener("click", () => {
        state.balanceIdx = idx;
        state.catMult = 1;
        state.anoMult = 1;
        renderBalancePresets();
        updateBalanceView();
      });
      balancePresetsEl.appendChild(btn);
    });
  }

  function formatHalfSide(terms, mult) {
    return terms
      .map((item) => {
        const coeff = item.n * mult;
        return `${coeff === 1 ? "" : coeff}${item.s}`;
      })
      .join(" + ");
  }

  function updateBalanceView() {
    const t = window.I18N[state.lang];
    const sc = BALANCE_SCENARIOS[state.balanceIdx];
    const leftE = state.catMult * sc.cathode.e;
    const rightE = state.anoMult * sc.anode.e;
    const isBalanced = leftE === rightE;

    balanceScenarioTitle.textContent = sc.title[state.lang];
    balCathodeEq.textContent = sc.cathode.eq;
    balAnodeEq.textContent = sc.anode.eq;

    cathodeMultDisplay.textContent = `${state.catMult}×`;
    anodeMultDisplay.textContent = `${state.anoMult}×`;
    cathodeStepperVal.textContent = `× ${state.catMult}`;
    anodeStepperVal.textContent = `× ${state.anoMult}`;
    cathodeEBadge.textContent = `${leftE} e⁻`;
    anodeEBadge.textContent = `${rightE} e⁻`;

    balanceStatusBadge.classList.toggle("is-balanced", isBalanced);
    balanceStatusIcon.textContent = isBalanced ? "✅" : "⚖️";
    balanceStatusText.textContent = isBalanced ? t.balancePromptPerfect : t.balancePromptAdjust;

    // Step 1: Scaled Half-Equations
    const catL = `${formatHalfSide(sc.cathode.reactants, state.catMult)} + ${leftE}e⁻`;
    const catR = formatHalfSide(sc.cathode.products, state.catMult);
    const anoL = formatHalfSide(sc.anode.reactants, state.anoMult);
    const anoR = `${formatHalfSide(sc.anode.products, state.anoMult)} + ${rightE}e⁻`;
    scaledMathText.innerHTML = `<div>(${state.catMult}×) ${catL} → ${catR}</div><div>(${state.anoMult}×) ${anoL} → ${anoR}</div>`;

    // Step 2 & 3
    if (isBalanced) {
      combinedMathText.innerHTML = `${formatHalfSide(sc.cathode.reactants, state.catMult)} + ${anoL} + <del>${leftE}e⁻</del> → ${catR} + ${formatHalfSide(sc.anode.products, state.anoMult)} + <del>${rightE}e⁻</del>`;
      // Check if user used minimal LCM or a multiple (e.g. 2x minimal)
      const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
      const factor = gcd(state.catMult, state.anoMult);
      if (factor > 1) {
        const simpNote = state.lang === "zh"
          ? `（已平衡！也可除以 ${factor} 化簡為最簡整數比：${sc.finalOverall}）`
          : `(Balanced! Divide by ${factor} for simplest form: ${sc.finalOverall})`;
        finalBalancedText.textContent = `${formatHalfSide(sc.cathode.reactants, state.catMult)} + ${anoL} → ${catR} + ${formatHalfSide(sc.anode.products, state.anoMult)}`;
        finalRatioText.textContent = `${simpNote} · ${sc.finalIonicNote[state.lang]}`;
      } else {
        finalBalancedText.textContent = sc.finalOverall;
        finalRatioText.textContent = sc.finalIonicNote[state.lang];
      }

      if (state.mode === "balance") {
        encouragementText.textContent = t.encouragements.balanced;
      }
    } else {
      combinedMathText.textContent =
        state.lang === "zh"
          ? `目前陰極獲得 ${leftE} 個 e⁻，陽極釋出 ${rightE} 個 e⁻，尚未相等，還不能直接消去電子！`
          : `Currently ${leftE} e⁻ gained vs ${rightE} e⁻ released — make them equal before cancelling!`;
      finalBalancedText.textContent = "—";
      finalRatioText.textContent =
        state.lang === "zh"
          ? "小秘訣：找兩邊電子數的最小公倍數！"
          : "Tip: Aim for the least common multiple of both electron counts!";
      if (state.mode === "balance") {
        encouragementText.textContent = t.balanceHintDefault;
      }
    }

    balanceCanvasCtrl.setState(sc, state.catMult, state.anoMult, state.lang);
  }

  // MODE 3: QUIZ LOGIC
  function renderQuiz() {
    const q = QUIZ_QUESTIONS[state.quizIdx];
    quizProgressBadge.textContent = `${state.quizIdx + 1} / ${QUIZ_QUESTIONS.length}`;
    quizTopicTag.textContent = q.topic[state.lang];
    quizQuestionText.textContent = q.question[state.lang];

    quizOptionsEl.innerHTML = "";
    q.options[state.lang].forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.className = "quiz-opt-btn";
      btn.textContent = optText;
      if (state.quizSelected !== null) {
        if (idx === q.correct) btn.classList.add("is-correct");
        else if (idx === state.quizSelected) btn.classList.add("is-try");
      }
      btn.addEventListener("click", () => {
        state.quizSelected = idx;
        renderQuiz();
      });
      quizOptionsEl.appendChild(btn);
    });

    if (state.quizSelected !== null) {
      const isRight = state.quizSelected === q.correct;
      const prefix = isRight
        ? state.lang === "zh" ? "🌟 答對了！" : "🌟 Spot on!"
        : state.lang === "zh" ? "💛 再想一下：" : "💛 Good try — here's why:";
      quizFeedbackEl.innerHTML = `<strong>${prefix}</strong> ${q.explain[state.lang]}`;
      quizFeedbackEl.hidden = false;
    } else if (state.quizHintShown) {
      quizFeedbackEl.innerHTML = `<strong>💡</strong> ${q.hint[state.lang]}`;
      quizFeedbackEl.hidden = false;
    } else {
      quizFeedbackEl.hidden = true;
    }

    quizPrevBtn.disabled = state.quizIdx === 0;
    quizNextBtn.disabled = state.quizIdx === QUIZ_QUESTIONS.length - 1;
  }

  // EVENT LISTENERS
  langBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.lang;
      langBtns.forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));
      applyI18n();
      renderPresetChips();
      renderBalancePresets();
      updateLab(false);
      updateBalanceView();
      renderQuiz();
      if (state.mode === "quiz") {
        encouragementText.textContent = window.I18N[state.lang].quizIntro;
      }
    });
  });

  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const nextMode = tab.dataset.mode;
      state.mode = nextMode;
      modeTabs.forEach((tEl) => {
        const active = tEl.dataset.mode === nextMode;
        tEl.classList.toggle("active", active);
        tEl.setAttribute("aria-selected", String(active));
      });
      Object.keys(viewPanels).forEach((k) => {
        viewPanels[k].classList.toggle("active", k === nextMode);
      });
      if (nextMode === "lab") updateLab(false);
      if (nextMode === "balance") updateBalanceView();
      if (nextMode === "quiz") {
        encouragementText.textContent = window.I18N[state.lang].quizIntro;
        renderQuiz();
      }
    });
  });

  electrolyteSelect.addEventListener("change", () => {
    state.electrolyte = electrolyteSelect.value;
    state.activePresetId = null;
    if (state.electrolyte === "al2o3") state.electrode = "inert";
    syncElectrodeButtons();
    renderPresetChips();
    updateLab(true);
  });

  electrodeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      state.electrode = btn.dataset.electrode;
      state.activePresetId = null;
      syncElectrodeButtons();
      renderPresetChips();
      updateLab(true);
    });
  });

  concSlider.addEventListener("input", () => {
    state.concentration = Number(concSlider.value);
    state.activePresetId = null;
    renderPresetChips();
    updateLab(false);
  });

  playPauseBtn.addEventListener("click", () => {
    state.running = !state.running;
    const t = window.I18N[state.lang];
    playPauseIcon.textContent = state.running ? "⏸" : "▶";
    playPauseLabel.textContent = state.running ? t.pauseBtn : t.playBtn;
    cellCanvasCtrl.setRunning(state.running);
  });

  resetCellBtn.addEventListener("click", () => {
    cellCanvasCtrl.reset();
  });

  indicatorToggleBtn.addEventListener("click", () => {
    state.showIndicator = !state.showIndicator;
    indicatorToggleBtn.classList.toggle("active", state.showIndicator);
    indicatorToggleBtn.setAttribute("aria-pressed", String(state.showIndicator));
    cellCanvasCtrl.setShowIndicator(state.showIndicator);
  });

  inspectPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      state.focusMode = pill.dataset.focus;
      cellCanvasCtrl.setFocusMode(state.focusMode);
      syncInspectPills();
    });
  });

  // Jump from Cell Lab straight to matching Balance scenario!
  jumpToBalanceBtn.addEventListener("click", () => {
    let targetId = "bal_h2so4";
    if (state.electrolyte === "al2o3") targetId = "bal_al2o3";
    else if (state.electrode === "copper" && state.electrolyte === "cuso4") targetId = "bal_cuso4_cu";
    else if (state.electrolyte === "cuso4") targetId = "bal_cuso4_inert";
    else if (state.electrolyte === "agno3") targetId = "bal_agno3_inert";
    else if (state.electrolyte === "nacl" && state.concentration >= 60) targetId = "bal_conc_nacl";

    const foundIdx = BALANCE_SCENARIOS.findIndex((s) => s.id === targetId);
    if (foundIdx >= 0) {
      state.balanceIdx = foundIdx;
      state.catMult = 1;
      state.anoMult = 1;
    }
    document.querySelector('.mode-tab[data-mode="balance"]').click();
    renderBalancePresets();
    updateBalanceView();
  });

  // Stepper buttons in Balance workbench
  document.getElementById("cathodeMinus").addEventListener("click", () => {
    state.catMult = Math.max(1, state.catMult - 1);
    updateBalanceView();
  });
  document.getElementById("cathodePlus").addEventListener("click", () => {
    state.catMult = Math.min(6, state.catMult + 1);
    updateBalanceView();
  });
  document.getElementById("anodeMinus").addEventListener("click", () => {
    state.anoMult = Math.max(1, state.anoMult - 1);
    updateBalanceView();
  });
  document.getElementById("anodePlus").addEventListener("click", () => {
    state.anoMult = Math.min(6, state.anoMult + 1);
    updateBalanceView();
  });

  // Quiz controls
  quizHintBtn.addEventListener("click", () => {
    state.quizHintShown = true;
    renderQuiz();
  });
  quizPrevBtn.addEventListener("click", () => {
    if (state.quizIdx > 0) {
      state.quizIdx--;
      state.quizSelected = null;
      state.quizHintShown = false;
      renderQuiz();
    }
  });
  quizNextBtn.addEventListener("click", () => {
    if (state.quizIdx < QUIZ_QUESTIONS.length - 1) {
      state.quizIdx++;
      state.quizSelected = null;
      state.quizHintShown = false;
      renderQuiz();
    }
  });

  // Initialize!
  applyI18n();
  renderPresetChips();
  syncElectrodeButtons();
  renderBalancePresets();
  updateLab(true);
  updateBalanceView();
  renderQuiz();
})();
