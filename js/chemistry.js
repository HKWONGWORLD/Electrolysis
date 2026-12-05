// Chemical Rules, Presets, Electrochemical Series & Balancing Model
window.ChemistryModel = (function () {
  const CATION_ECS = [
    { id: "K+", label: "K⁺", ease: 1 },
    { id: "Na+", label: "Na⁺", ease: 2 },
    { id: "Ca2+", label: "Ca²⁺", ease: 3 },
    { id: "Mg2+", label: "Mg²⁺", ease: 4 },
    { id: "Al3+", label: "Al³⁺", ease: 5 },
    { id: "Zn2+", label: "Zn²⁺", ease: 6 },
    { id: "Fe2+", label: "Fe²⁺", ease: 7 },
    { id: "H+", label: "H⁺", ease: 8 },
    { id: "Cu2+", label: "Cu²⁺", ease: 9 },
    { id: "Ag+", label: "Ag⁺", ease: 10 }
  ];

  const ANION_ECS = [
    { id: "SO42-", label: "SO₄²⁻", ease: 1 },
    { id: "NO3-", label: "NO₃⁻", ease: 2 },
    { id: "Cl-", label: "Cl⁻", ease: 3 },
    { id: "Br-", label: "Br⁻", ease: 4 },
    { id: "I-", label: "I⁻", ease: 5 },
    { id: "OH-", label: "OH⁻", ease: 6 }
  ];

  const PRESETS = [
    {
      id: "dilute_nacl",
      electrolyte: "nacl",
      concentration: 15,
      electrode: "inert",
      label: { en: "Dilute NaCl(aq)", zh: "稀氯化鈉溶液" }
    },
    {
      id: "conc_nacl",
      electrolyte: "nacl",
      concentration: 90,
      electrode: "inert",
      label: { en: "Conc. NaCl(aq) · Brine", zh: "濃氯化鈉溶液（濃鹽水）" }
    },
    {
      id: "cuso4_inert",
      electrolyte: "cuso4",
      concentration: 50,
      electrode: "inert",
      label: { en: "CuSO₄(aq) + Graphite", zh: "硫酸銅 + 石墨電極" }
    },
    {
      id: "cuso4_copper",
      electrolyte: "cuso4",
      concentration: 50,
      electrode: "copper",
      label: { en: "CuSO₄(aq) + Copper", zh: "硫酸銅 + 銅電極" }
    },
    {
      id: "h2so4_dilute",
      electrolyte: "h2so4",
      concentration: 30,
      electrode: "inert",
      label: { en: "Dilute H₂SO₄(aq)", zh: "稀硫酸（酸化水）" }
    },
    {
      id: "agno3_inert",
      electrolyte: "agno3",
      concentration: 45,
      electrode: "inert",
      label: { en: "AgNO₃(aq) + Graphite", zh: "硝酸銀 + 石墨電極" }
    },
    {
      id: "al2o3_molten",
      electrolyte: "al2o3",
      concentration: 100,
      electrode: "inert",
      label: { en: "Molten Al₂O₃(l)", zh: "熔融氧化鋁" }
    }
  ];

  // Computes the complete chemical behavior of the electrolytic cell from state
  function analyzeCell(state) {
    const { electrolyte, concentration, electrode } = state;
    const isMolten = electrolyte === "al2o3";
    const effElectrode = isMolten ? "inert" : electrode;
    const isConcentrated = concentration >= 60;
    const molarity = isMolten ? null : (0.05 + (concentration / 100) * 3.95).toFixed(2);

    // Base ions present in solution
    let cationsPresent = [];
    let anionsPresent = [];
    let solutionBaseColor = { r: 222, g: 242, b: 250, a: 0.45 }; // clear watery sky tint
    let blueIntensity = 0; // for Cu2+

    if (electrolyte === "nacl") {
      cationsPresent = ["Na+", "H+"];
      anionsPresent = ["Cl-", "OH-"];
    } else if (electrolyte === "cuso4") {
      cationsPresent = ["Cu2+", "H+"];
      anionsPresent = ["SO42-", "OH-"];
      blueIntensity = 0.28 + (concentration / 100) * 0.45;
      solutionBaseColor = { r: 95, g: 175, b: 235, a: blueIntensity };
    } else if (electrolyte === "h2so4") {
      cationsPresent = ["H+"];
      anionsPresent = ["SO42-", "OH-"];
    } else if (electrolyte === "agno3") {
      cationsPresent = ["Ag+", "H+"];
      anionsPresent = ["NO3-", "OH-"];
    } else if (electrolyte === "al2o3") {
      cationsPresent = ["Al3+"];
      anionsPresent = ["O2-"];
      solutionBaseColor = { r: 255, g: 205, b: 145, a: 0.55 }; // warm molten cryolite/alumina glow
    }

    // Determine Cathode Reaction
    let cathode = {};
    if (electrolyte === "al2o3") {
      cathode = {
        winnerIon: "Al3+",
        eq: "Al³⁺(l) + 3e⁻ → Al(l)",
        electrons: 3,
        productType: "liquid_metal",
        productLabel: "Al",
        depositColor: "#C8D0D8",
        obs: {
          en: "Silvery molten aluminium pools at the bottom cathode",
          zh: "銀白色熔融鋁在底部陰極聚集"
        },
        microParticles: { inIon: "Al³⁺", outSpecies: "Al" }
      };
    } else if (electrolyte === "cuso4") {
      cathode = {
        winnerIon: "Cu2+",
        eq: "Cu²⁺(aq) + 2e⁻ → Cu(s)",
        electrons: 2,
        productType: "plating",
        productLabel: "Cu",
        depositColor: "#C86D44",
        obs: {
          en: "Reddish-brown copper plates onto cathode (mass increases)",
          zh: "紅棕色銅鍍在陰極表面（質量增加）"
        },
        microParticles: { inIon: "Cu²⁺", outSpecies: "Cu" }
      };
    } else if (electrolyte === "agno3") {
      cathode = {
        winnerIon: "Ag+",
        eq: "Ag⁺(aq) + e⁻ → Ag(s)",
        electrons: 1,
        productType: "plating",
        productLabel: "Ag",
        depositColor: "#DCE3EA",
        obs: {
          en: "Shiny silvery-grey silver deposits on cathode (mass increases)",
          zh: "閃亮銀灰色銀沉積在陰極表面（質量增加）"
        },
        microParticles: { inIon: "Ag⁺", outSpecies: "Ag" }
      };
    } else {
      // NaCl(aq) or H2SO4(aq) -> H+ discharges
      cathode = {
        winnerIon: "H+",
        eq: "2H⁺(aq) + 2e⁻ → H₂(g)",
        electrons: 2,
        productType: "gas",
        gasFormula: "H₂",
        gasColor: "rgba(255, 255, 255, 0.85)",
        obs: {
          en: "Colourless H₂ gas bubbles form (burns with a 'pop' sound)",
          zh: "產生無色氫氣氣泡（點燃時有爆鳴聲）"
        },
        microParticles: { inIon: "H⁺", outSpecies: "H₂" }
      };
    }

    // Determine Anode Reaction & Dominant Factor
    let anode = {};
    let dominantFactor = "ecs"; // 'ecs' | 'conc' | 'electrode' | 'molten'

    if (electrolyte === "al2o3") {
      dominantFactor = "molten";
      anode = {
        winnerIon: "O2-",
        eq: "2O²⁻(l) → O₂(g) + 4e⁻",
        electrons: 4,
        productType: "gas",
        gasFormula: "O₂",
        gasColor: "rgba(210, 240, 255, 0.85)",
        obs: {
          en: "O₂ gas bubbles form at carbon anode (reacts slowly with hot carbon to give CO₂)",
          zh: "碳陽極產生氧氣氣泡（高溫下會與碳反應消耗陽極）"
        },
        microParticles: { inIon: "O²⁻", outSpecies: "O₂" }
      };
    } else if (effElectrode === "copper") {
      dominantFactor = "electrode";
      anode = {
        winnerIon: "Cu(s)",
        eq: "Cu(s) → Cu²⁺(aq) + 2e⁻",
        electrons: 2,
        productType: "dissolve",
        productLabel: "Cu²⁺",
        obs: {
          en: "Copper anode dissolves into Cu²⁺(aq) ions (anode gets thinner)",
          zh: "銅陽極溶解成 Cu²⁺(aq) 離子進入溶液（陽極變細）"
        },
        microParticles: { inIon: "Cu", outSpecies: "Cu²⁺" }
      };
    } else if (electrolyte === "nacl" && isConcentrated) {
      dominantFactor = "conc";
      anode = {
        winnerIon: "Cl-",
        eq: "2Cl⁻(aq) → Cl₂(g) + 2e⁻",
        electrons: 2,
        productType: "gas",
        gasFormula: "Cl₂",
        gasColor: "rgba(208, 232, 130, 0.88)",
        obs: {
          en: "Pale greenish-yellow Cl₂ gas forms (bleaches moist litmus paper)",
          zh: "產生淡黃綠色氯氣（能漂白濕潤石蕊試紙）"
        },
        microParticles: { inIon: "Cl⁻", outSpecies: "Cl₂" }
      };
    } else {
      dominantFactor = "ecs";
      anode = {
        winnerIon: "OH-",
        eq: "4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻",
        electrons: 4,
        productType: "gas",
        gasFormula: "O₂",
        gasColor: "rgba(212, 239, 252, 0.85)",
        obs: {
          en: "Colourless O₂ gas bubbles form (relights a glowing splint)",
          zh: "產生無色氧氣氣泡（能使帶火星木條復燃）"
        },
        microParticles: { inIon: "OH⁻", outSpecies: "O₂" }
      };
    }

    // Balancing LCM & Overall Equation
    const lcm = (a, b) => {
      const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y));
      return (a * b) / gcd(a, b);
    };
    const eTotal = lcm(cathode.electrons, anode.electrons);
    const catMult = eTotal / cathode.electrons;
    const anoMult = eTotal / anode.electrons;

    let overall = buildOverallEquation(electrolyte, effElectrode, isConcentrated, catMult, anoMult, eTotal);

    // Solution pH & Colour Evolution Notes
    let solutionEvolution = getSolutionEvolution(electrolyte, effElectrode, isConcentrated);

    // Reason Narrative (bilingual)
    let narrative = buildNarrative(electrolyte, effElectrode, isConcentrated, dominantFactor, cathode, anode);

    return {
      electrolyte,
      concentration,
      molarity,
      isConcentrated,
      isMolten,
      electrode: effElectrode,
      cationsPresent,
      anionsPresent,
      solutionBaseColor,
      blueIntensity,
      cathode,
      anode,
      dominantFactor,
      eTotal,
      catMult,
      anoMult,
      overall,
      solutionEvolution,
      narrative
    };
  }

  function buildOverallEquation(electrolyte, electrode, isConcentrated, catMult, anoMult, eTotal) {
    if (electrolyte === "al2o3") {
      return {
        eq: "2Al₂O₃(l) → 4Al(l) + 3O₂(g)",
        ratio: {
          en: "Mole ratio Al : O₂ = 4 : 3 (12 e⁻ transferred)",
          zh: "莫耳比 Al : O₂ = 4 : 3（共轉移 12 個電子）"
        },
        gasRatio: { cathode: 0, anode: 3 }
      };
    }
    if (electrode === "copper") {
      if (electrolyte === "cuso4") {
        return {
          eq: "Cu(anode) → Cu(cathode)   [net [Cu²⁺] unchanged]",
          ratio: {
            en: "1 mol Cu dissolved at anode = 1 mol Cu plated at cathode (2 e⁻)",
            zh: "陽極溶解 1 mol Cu = 陰極析出 1 mol Cu（轉移 2 個電子）"
          },
          gasRatio: { cathode: 0, anode: 0 }
        };
      }
      if (electrolyte === "agno3") {
        return {
          eq: "2Ag⁺(aq) + Cu(s) → 2Ag(s) + Cu²⁺(aq)",
          ratio: {
            en: "2 mol Ag plated per 1 mol Cu dissolved (2 e⁻ transferred)",
            zh: "每溶解 1 mol 銅陽極，陰極析出 2 mol 銀（轉移 2 個電子）"
          },
          gasRatio: { cathode: 0, anode: 0 }
        };
      }
      return {
        eq: "2H⁺(aq) + Cu(s) → H₂(g) + Cu²⁺(aq)",
        ratio: {
          en: "1 mol H₂ gas formed per 1 mol Cu dissolved (2 e⁻ transferred)",
          zh: "每溶解 1 mol 銅陽極，陰極產生 1 mol H₂（轉移 2 個電子）"
        },
        gasRatio: { cathode: 1, anode: 0 }
      };
    }

    // Inert electrodes
    if (electrolyte === "nacl") {
      if (isConcentrated) {
        return {
          eq: "2H₂O(l) + 2Cl⁻(aq) → H₂(g) + Cl₂(g) + 2OH⁻(aq)",
          ratio: {
            en: "Gas volume ratio H₂ : Cl₂ = 1 : 1 (2 e⁻ transferred)",
            zh: "氣體體積比 H₂ : Cl₂ = 1 : 1（轉移 2 個電子）"
          },
          gasRatio: { cathode: 1, anode: 1 }
        };
      }
      return {
        eq: "2H₂O(l) → 2H₂(g) + O₂(g)",
        ratio: {
          en: "Gas volume ratio H₂ : O₂ = 2 : 1 (4 e⁻ transferred)",
          zh: "氣體體積比 H₂ : O₂ = 2 : 1（轉移 4 個電子）"
        },
        gasRatio: { cathode: 2, anode: 1 }
      };
    }

    if (electrolyte === "h2so4") {
      return {
        eq: "2H₂O(l) → 2H₂(g) + O₂(g)",
        ratio: {
          en: "Gas volume ratio H₂ : O₂ = 2 : 1 (4 e⁻ transferred)",
          zh: "氣體體積比 H₂ : O₂ = 2 : 1（轉移 4 個電子）"
        },
        gasRatio: { cathode: 2, anode: 1 }
      };
    }

    if (electrolyte === "cuso4") {
      return {
        eq: "2Cu²⁺(aq) + 2H₂O(l) → 2Cu(s) + O₂(g) + 4H⁺(aq)",
        ratio: {
          en: "2 mol Cu plated per 1 mol O₂ gas (4 e⁻ transferred)",
          zh: "每析出 2 mol 銅，同時產生 1 mol O₂（轉移 4 個電子）"
        },
        gasRatio: { cathode: 0, anode: 1 }
      };
    }

    if (electrolyte === "agno3") {
      return {
        eq: "4Ag⁺(aq) + 2H₂O(l) → 4Ag(s) + O₂(g) + 4H⁺(aq)",
        ratio: {
          en: "4 mol Ag plated per 1 mol O₂ gas (4 e⁻ transferred)",
          zh: "每析出 4 mol 銀，同時產生 1 mol O₂（轉移 4 個電子）"
        },
        gasRatio: { cathode: 0, anode: 1 }
      };
    }

    return {
      eq: "",
      ratio: { en: "", zh: "" },
      gasRatio: { cathode: 0, anode: 0 }
    };
  }

  function getSolutionEvolution(electrolyte, electrode, isConcentrated) {
    if (electrolyte === "al2o3") {
      return { cathodeHalo: "none", anodeHalo: "none", fadesBlue: false, turnsBlue: false };
    }
    if (electrode === "copper") {
      if (electrolyte === "cuso4") {
        return {
          cathodeHalo: "none",
          anodeHalo: "blueCu",
          fadesBlue: false,
          turnsBlue: false,
          note: {
            en: "Blue colour stays constant because Cu²⁺ removed at cathode is replaced at anode!",
            zh: "藍色維持不變，因為陰極消耗的 Cu²⁺ 剛好由陽極溶解補充！"
          }
        };
      }
      return {
        cathodeHalo: electrolyte === "nacl" || electrolyte === "h2so4" ? "alkaline" : "none",
        anodeHalo: "blueCu",
        fadesBlue: false,
        turnsBlue: true,
        note: {
          en: "Solution gradually turns blue as Cu²⁺ enters from the dissolving copper anode.",
          zh: "銅陽極溶解產生 Cu²⁺，使溶液逐漸變成藍色。"
        }
      };
    }
    if (electrolyte === "cuso4") {
      return {
        cathodeHalo: "none",
        anodeHalo: "acidic",
        fadesBlue: true,
        turnsBlue: false,
        note: {
          en: "Blue colour fades as Cu²⁺ deposits; solution becomes acidic (H⁺ & SO₄²⁻ remain).",
          zh: "隨著 Cu²⁺ 析出，溶液藍色漸漸變淡，並因留下 H⁺ 而呈酸性。"
        }
      };
    }
    if (electrolyte === "agno3") {
      return {
        cathodeHalo: "none",
        anodeHalo: "acidic",
        fadesBlue: false,
        turnsBlue: false,
        note: {
          en: "Solution becomes acidic (HNO₃ forms) as Ag⁺ and OH⁻ are removed.",
          zh: "Ag⁺ 與 OH⁻ 放電消耗後，溶液中留下 H⁺ 與 NO₃⁻（變為酸性）。"
        }
      };
    }
    if (electrolyte === "nacl" && isConcentrated) {
      return {
        cathodeHalo: "alkaline",
        anodeHalo: "bleach",
        fadesBlue: false,
        turnsBlue: false,
        note: {
          en: "Cathode region turns alkaline (NaOH forms); Cl₂ near anode bleaches indicator.",
          zh: "陰極消耗 H⁺ 後留下 OH⁻（溶液變鹼性，生成 NaOH）；陽極氯氣會使指示劑褪色。"
        }
      };
    }
    return {
      cathodeHalo: "alkaline",
      anodeHalo: "acidic",
      fadesBlue: false,
      turnsBlue: false,
      note: {
        en: "Only water is decomposed! H⁺ leaves excess OH⁻ at cathode, OH⁻ leaves excess H⁺ at anode.",
        zh: "本質上是電解水！陰極局部偏鹼，陽極局部偏酸，總體積比 H₂ : O₂ = 2 : 1。"
      }
    };
  }

  function buildNarrative(electrolyte, electrode, isConcentrated, dominantFactor, cathode, anode) {
    if (electrolyte === "al2o3") {
      return {
        en: [
          "<strong>Why Al³⁺ & O²⁻?</strong> In molten Al₂O₃, there is <strong>no water</strong> (no H⁺ or OH⁻ competing). Al³⁺ moves to the cathode to form liquid aluminium, and O²⁻ oxidizes to O₂ at the anode.",
          "<strong>Why balancing matters:</strong> Al³⁺ needs <strong>3 e⁻</strong> while 2 O²⁻ releases <strong>4 e⁻</strong>. Their least common multiple is <strong>12 e⁻</strong> → 4 Al³⁺ + 6 O²⁻ → 4 Al + 3 O₂!"
        ],
        zh: [
          "<strong>為什麼是 Al³⁺ 和 O²⁻ 放電？</strong>在熔融氧化鋁中<strong>沒有水分子</strong>（沒有 H⁺ 或 OH⁻ 競爭）。Al³⁺ 移向陰極還原成液態鋁，O²⁻ 移向陽極氧化成氧氣。",
          "<strong>為什麼要平衡電子？</strong>每個 Al³⁺ 需要 <strong>3 個 e⁻</strong>，而 2 個 O²⁻ 釋出 <strong>4 個 e⁻</strong>，最小公倍數是 <strong>12 個 e⁻</strong> → 4 Al³⁺ + 6 O²⁻ → 4 Al + 3 O₂！"
        ]
      };
    }

    if (electrode === "copper") {
      return {
        en: [
          `<strong>Cathode (ECS Rule):</strong> ${cathode.winnerIon.replace("+", "⁺").replace("2", "²")} is lower in the Electrochemical Series, so it gains electrons easily: ${cathode.eq}.`,
          `<strong>Anode (Active Metal Electrode wins!):</strong> Instead of forcing OH⁻ or anions to lose electrons, <strong>copper metal atoms in the anode oxidize much more easily</strong> (${anode.eq}). So the copper electrode itself dissolves!`
        ],
        zh: [
          `<strong>陰極（電化學序原則）：</strong>較易還原的離子優先得到電子：${cathode.eq}。`,
          `<strong>陽極（活性金屬電極勝出！）：</strong>銅電極不是惰性的——<strong>銅金屬原子比 OH⁻ 和其他陰離子更容易失去電子</strong>，因此銅陽極本身直接氧化溶解：${anode.eq}！`
        ]
      };
    }

    if (electrolyte === "nacl" && isConcentrated) {
      return {
        en: [
          "<strong>Cathode (ECS Rule):</strong> Between Na⁺ and H⁺, H⁺ is much lower in the Electrochemical Series, so H⁺ gains electrons to form H₂(g). Na⁺ stays in solution.",
          "<strong>Anode (Concentration Factor overrides ECS!):</strong> Normally OH⁻ discharges before Cl⁻. However, in <strong>concentrated NaCl(aq)</strong>, Cl⁻ ions vastly outnumber OH⁻ ions around the anode, so <strong>Cl⁻ discharges preferentially</strong> to form Cl₂(g)!"
        ],
        zh: [
          "<strong>陰極（電化學序原則）：</strong>在 Na⁺ 與 H⁺ 之間，H⁺ 在電化學序中位置較低，優先獲得電子生成 H₂(g)，Na⁺ 留在溶液中。",
          "<strong>陽極（濃度效應逆轉放電次序！）：</strong>原本 OH⁻ 比 Cl⁻ 更容易放電；但在<strong>濃氯化鈉溶液</strong>中，Cl⁻ 數量遠遠多於 OH⁻ 並包圍陽極，因此 <strong>Cl⁻ 優先放電</strong>產生 Cl₂(g)！"
        ]
      };
    }

    if (electrolyte === "h2so4") {
      return {
        en: [
          "<strong>Cathode (ECS Rule):</strong> H⁺ ions accept electrons to form H₂(g): 2H⁺ + 2e⁻ → H₂.",
          "<strong>Anode (ECS Rule — SO₄²⁻ never discharges):</strong> Even if H₂SO₄ concentration increases, SO₄²⁻ is too stable to oxidize in water. OH⁻ always discharges to give O₂(g). Notice why H₂ : O₂ = 2 : 1 — it takes <strong>4 e⁻</strong> per O₂, which produces <strong>2 H₂</strong>!"
        ],
        zh: [
          "<strong>陰極（電化學序原則）：</strong>H⁺ 離子得到電子還原為氫氣：2H⁺ + 2e⁻ → H₂。",
          "<strong>陽極（硫酸根永不放電）：</strong>即使提高硫酸濃度，SO₄²⁻ 非常穩定，在水中仍不會放電，始終由 OH⁻ 氧化產生 O₂(g)。因為每生成 1 個 O₂ 會釋出 <strong>4 個 e⁻</strong>，足以在陰極生成 <strong>2 個 H₂</strong>，所以氣體體積比是 2 : 1！"
        ]
      };
    }

    if (electrolyte === "cuso4") {
      return {
        en: [
          "<strong>Cathode (ECS Rule):</strong> Between Cu²⁺ and H⁺, <strong>Cu²⁺ is lower</strong> in the Electrochemical Series, so Cu²⁺ discharges preferentially and coats the graphite cathode with brown copper.",
          "<strong>Anode (ECS Rule):</strong> Between SO₄²⁻ and OH⁻, <strong>OH⁻ is lower</strong> and discharges to give O₂(g). Because 4OH⁻ releases 4e⁻ while Cu²⁺ takes 2e⁻, <strong>2 Cu atoms plate for every 1 O₂ molecule</strong>!"
        ],
        zh: [
          "<strong>陰極（電化學序原則）：</strong>在 Cu²⁺ 與 H⁺ 之間，<strong>Cu²⁺ 在電化學序中更低</strong>，因此優先放電，在石墨陰極鍍上一層紅棕色銅。",
          "<strong>陽極（電化學序原則）：</strong>SO₄²⁻ 極難放電，由 <strong>OH⁻ 優先放電</strong>產生氧氣。由於產生 1 個 O₂ 釋出 4 個電子，而每個 Cu²⁺ 只需 2 個電子，因此<strong>每產生 1 個 O₂ 會同時析出 2 個銅原子</strong>！"
        ]
      };
    }

    if (electrolyte === "agno3") {
      return {
        en: [
          "<strong>Cathode (ECS Rule):</strong> Ag⁺ sits at the very bottom of the Electrochemical Series, so Ag⁺ reduces effortlessly to shiny silver metal (Ag⁺ + e⁻ → Ag).",
          "<strong>Anode (ECS Rule):</strong> NO₃⁻ never discharges in aqueous solution, so OH⁻ oxidizes to O₂(g). Balancing electrons: <strong>4 Ag⁺ + 4e⁻</strong> matches <strong>4OH⁻ → O₂ + 2H₂O + 4e⁻</strong>!"
        ],
        zh: [
          "<strong>陰極（電化學序原則）：</strong>Ag⁺ 位於電化學序最底端，非常容易得電子還原成銀金屬（Ag⁺ + e⁻ → Ag）。",
          "<strong>陽極（電化學序原則）：</strong>NO₃⁻ 在水溶液中不放電，由 OH⁻ 氧化生成 O₂(g)。電子平衡時需要 <strong>4 個 Ag⁺</strong> 才能配對釋出 4 個電子的 OH⁻ 半反應！"
        ]
      };
    }

    // Dilute NaCl
    return {
      en: [
        "<strong>Cathode (ECS Rule):</strong> Between Na⁺ and H⁺ (from water), H⁺ is lower in the Electrochemical Series, so H⁺ gains electrons to form H₂(g).",
        "<strong>Anode (ECS Rule at low concentration):</strong> Because Cl⁻ is dilute, OH⁻ wins according to the Electrochemical Series and oxidizes to O₂(g). Overall, only water is electrolyzed in a 2 : 1 volume ratio!"
      ],
      zh: [
        "<strong>陰極（電化學序原則）：</strong>Na⁺ 非常活潑、極難還原，因此位置較低的 H⁺ 優先放電產生 H₂(g)。",
        "<strong>陽極（低濃度時遵循電化學序）：</strong>由於 Cl⁻ 濃度低，位置較低的 OH⁻ 優先放電生成 O₂(g)。結果等同於電解水，H₂ 與 O₂ 體積比為 2 : 1！"
      ]
    };
  }

  // Scenarios specifically curated for the "Balance Electrons" interactive workbench
  const BALANCE_SCENARIOS = [
    {
      id: "bal_cuso4_inert",
      title: { en: "CuSO₄(aq) · Inert Electrodes", zh: "硫酸銅溶液 · 惰性電極" },
      subtitle: { en: "2 e⁻ vs 4 e⁻ → LCM = 4 e⁻", zh: "2 個 e⁻ 對 4 個 e⁻ → 最小公倍數 4 e⁻" },
      cathode: {
        eq: "Cu²⁺(aq) + 2e⁻ → Cu(s)",
        e: 2,
        reactants: [{ n: 1, s: "Cu²⁺(aq)" }],
        products: [{ n: 1, s: "Cu(s)" }],
        particle: { label: "Cu", color: "#C86D44", shape: "atom" }
      },
      anode: {
        eq: "4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻",
        e: 4,
        reactants: [{ n: 4, s: "OH⁻(aq)" }],
        products: [{ n: 1, s: "O₂(g)" }, { n: 2, s: "H₂O(l)" }],
        particle: { label: "O₂", color: "#5FA8D3", shape: "diatomic" }
      },
      finalOverall: "2Cu²⁺(aq) + 4OH⁻(aq) → 2Cu(s) + O₂(g) + 2H₂O(l)",
      finalIonicNote: {
        en: "Also written as: 2CuSO₄(aq) + 2H₂O(l) → 2Cu(s) + O₂(g) + 2H₂SO₄(aq)  |  Ratio Cu : O₂ = 2 : 1",
        zh: "也可寫作：2CuSO₄(aq) + 2H₂O(l) → 2Cu(s) + O₂(g) + 2H₂SO₄(aq) ｜ 莫耳比 Cu : O₂ = 2 : 1"
      }
    },
    {
      id: "bal_h2so4",
      title: { en: "Dilute H₂SO₄(aq) / Dilute NaCl(aq)", zh: "稀硫酸 / 稀氯化鈉溶液" },
      subtitle: { en: "2 e⁻ vs 4 e⁻ → 2 : 1 H₂ to O₂", zh: "2 個 e⁻ 對 4 個 e⁻ → H₂ : O₂ = 2 : 1" },
      cathode: {
        eq: "2H⁺(aq) + 2e⁻ → H₂(g)",
        e: 2,
        reactants: [{ n: 2, s: "H⁺(aq)" }],
        products: [{ n: 1, s: "H₂(g)" }],
        particle: { label: "H₂", color: "#6898C8", shape: "diatomic" }
      },
      anode: {
        eq: "4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻",
        e: 4,
        reactants: [{ n: 4, s: "OH⁻(aq)" }],
        products: [{ n: 1, s: "O₂(g)" }, { n: 2, s: "H₂O(l)" }],
        particle: { label: "O₂", color: "#D96B43", shape: "diatomic" }
      },
      finalOverall: "2H₂O(l) → 2H₂(g) + O₂(g)",
      finalIonicNote: {
        en: "4H⁺ + 4OH⁻ combine into 4H₂O, cancelling 2H₂O on right → 2H₂O → 2H₂ + O₂ (2:1 gas volume!)",
        zh: "4H⁺ 與 4OH⁻ 結合為 4H₂O，與右邊 2H₂O 約簡 → 2H₂O → 2H₂ + O₂（氣體體積比 2:1！）"
      }
    },
    {
      id: "bal_agno3_inert",
      title: { en: "AgNO₃(aq) · Inert Electrodes", zh: "硝酸銀溶液 · 惰性電極" },
      subtitle: { en: "1 e⁻ vs 4 e⁻ → LCM = 4 e⁻", zh: "1 個 e⁻ 對 4 個 e⁻ → 最小公倍數 4 e⁻" },
      cathode: {
        eq: "Ag⁺(aq) + e⁻ → Ag(s)",
        e: 1,
        reactants: [{ n: 1, s: "Ag⁺(aq)" }],
        products: [{ n: 1, s: "Ag(s)" }],
        particle: { label: "Ag", color: "#A9B5C2", shape: "atom" }
      },
      anode: {
        eq: "4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻",
        e: 4,
        reactants: [{ n: 4, s: "OH⁻(aq)" }],
        products: [{ n: 1, s: "O₂(g)" }, { n: 2, s: "H₂O(l)" }],
        particle: { label: "O₂", color: "#5FA8D3", shape: "diatomic" }
      },
      finalOverall: "4Ag⁺(aq) + 4OH⁻(aq) → 4Ag(s) + O₂(g) + 2H₂O(l)",
      finalIonicNote: {
        en: "4 mol Ag deposit for every 1 mol O₂ gas formed (4 e⁻ transferred)",
        zh: "每產生 1 mol O₂ 氣體，陰極就析出 4 mol 銀（轉移 4 個電子）"
      }
    },
    {
      id: "bal_al2o3",
      title: { en: "Molten Al₂O₃(l) · Hall-Héroult", zh: "熔融氧化鋁 · 工業煉鋁" },
      subtitle: { en: "3 e⁻ vs 4 e⁻ → LCM = 12 e⁻!", zh: "3 個 e⁻ 對 4 個 e⁻ → 最小公倍數 12 e⁻！" },
      cathode: {
        eq: "Al³⁺(l) + 3e⁻ → Al(l)",
        e: 3,
        reactants: [{ n: 1, s: "Al³⁺(l)" }],
        products: [{ n: 1, s: "Al(l)" }],
        particle: { label: "Al", color: "#8FA1B3", shape: "atom" }
      },
      anode: {
        eq: "2O²⁻(l) → O₂(g) + 4e⁻",
        e: 4,
        reactants: [{ n: 2, s: "O²⁻(l)" }],
        products: [{ n: 1, s: "O₂(g)" }],
        particle: { label: "O₂", color: "#D96B43", shape: "diatomic" }
      },
      finalOverall: "4Al³⁺(l) + 6O²⁻(l) → 4Al(l) + 3O₂(g)",
      finalIonicNote: {
        en: "Equivalently: 2Al₂O₃(l) → 4Al(l) + 3O₂(g)  |  Ratio Al : O₂ = 4 : 3 (12 e⁻)",
        zh: "等價於：2Al₂O₃(l) → 4Al(l) + 3O₂(g) ｜ 莫耳比 Al : O₂ = 4 : 3（12 個電子）"
      }
    },
    {
      id: "bal_conc_nacl",
      title: { en: "Conc. NaCl(aq) · Brine", zh: "濃氯化鈉溶液（濃鹽水）" },
      subtitle: { en: "2 e⁻ vs 2 e⁻ → 1 : 1 H₂ to Cl₂", zh: "2 個 e⁻ 對 2 個 e⁻ → H₂ : Cl₂ = 1 : 1" },
      cathode: {
        eq: "2H⁺(aq) + 2e⁻ → H₂(g)",
        e: 2,
        reactants: [{ n: 2, s: "H⁺(aq)" }],
        products: [{ n: 1, s: "H₂(g)" }],
        particle: { label: "H₂", color: "#6898C8", shape: "diatomic" }
      },
      anode: {
        eq: "2Cl⁻(aq) → Cl₂(g) + 2e⁻",
        e: 2,
        reactants: [{ n: 2, s: "Cl⁻(aq)" }],
        products: [{ n: 1, s: "Cl₂(g)" }],
        particle: { label: "Cl₂", color: "#8DB838", shape: "diatomic" }
      },
      finalOverall: "2H⁺(aq) + 2Cl⁻(aq) → H₂(g) + Cl₂(g)",
      finalIonicNote: {
        en: "Since H⁺ comes from H₂O: 2H₂O(l) + 2Cl⁻(aq) → H₂(g) + Cl₂(g) + 2OH⁻(aq) (Ratio 1:1)",
        zh: "因 H⁺ 來自水分子解離：2H₂O(l) + 2Cl⁻(aq) → H₂(g) + Cl₂(g) + 2OH⁻(aq)（氣體體積比 1:1）"
      }
    },
    {
      id: "bal_cuso4_cu",
      title: { en: "CuSO₄(aq) · Copper Electrodes", zh: "硫酸銅溶液 · 銅電極" },
      subtitle: { en: "2 e⁻ vs 2 e⁻ → Active Anode", zh: "2 個 e⁻ 對 2 個 e⁻ → 活性陽極溶解" },
      cathode: {
        eq: "Cu²⁺(aq) + 2e⁻ → Cu(s)",
        e: 2,
        reactants: [{ n: 1, s: "Cu²⁺(aq)" }],
        products: [{ n: 1, s: "Cu(s)" }],
        particle: { label: "Cu", color: "#C86D44", shape: "atom" }
      },
      anode: {
        eq: "Cu(s) → Cu²⁺(aq) + 2e⁻",
        e: 2,
        reactants: [{ n: 1, s: "Cu(s, anode)" }],
        products: [{ n: 1, s: "Cu²⁺(aq)" }],
        particle: { label: "Cu²⁺", color: "#4D94CC", shape: "atom" }
      },
      finalOverall: "Cu(s, anode) → Cu(s, cathode)",
      finalIonicNote: {
        en: "Every Cu²⁺ reduced at the cathode is replaced by 1 Cu atom dissolving at the anode!",
        zh: "陰極每還原析出 1 個 Cu²⁺，陽極就剛好溶解補充 1 個 Cu²⁺！"
      }
    }
  ];

  // Lightweight Concept Check Questions
  const QUIZ_QUESTIONS = [
    {
      topic: { en: "Electrochemical Series", zh: "電化學序" },
      question: {
        en: "When dilute NaCl(aq) is electrolysed with graphite electrodes, what gas forms at the cathode (−)?",
        zh: "用石墨電極電解稀氯化鈉溶液時，陰極（負極）會產生什麼氣體？"
      },
      options: {
        en: ["Hydrogen gas, H₂(g)", "Sodium metal, Na(s)", "Oxygen gas, O₂(g)", "Chlorine gas, Cl₂(g)"],
        zh: ["氫氣 H₂(g)", "金屬鈉 Na(s)", "氧氣 O₂(g)", "氯氣 Cl₂(g)"]
      },
      correct: 0,
      hint: {
        en: "Compare Na⁺ and H⁺ in the Electrochemical Series — which one is lower and easier to discharge?",
        zh: "比較電化學序中 Na⁺ 與 H⁺ 的位置，哪一種離子位置較低、更容易得到電子？"
      },
      explain: {
        en: "H⁺ sits much lower than Na⁺ in the Electrochemical Series, so H⁺ gains electrons (2H⁺ + 2e⁻ → H₂) preferentially.",
        zh: "H⁺ 在電化學序的位置遠低於 Na⁺，因此 H⁺ 會優先得到電子還原為氫氣（2H⁺ + 2e⁻ → H₂）。"
      }
    },
    {
      topic: { en: "Concentration Effect", zh: "濃度效應" },
      question: {
        en: "Why does concentrated NaCl(aq) produce Cl₂(g) at the anode instead of O₂(g)?",
        zh: "為什麼電解濃氯化鈉溶液時，陽極會產生氯氣 Cl₂(g) 而不是氧氣 O₂(g)？"
      },
      options: {
        en: [
          "Cl⁻ concentration is so high it overrides the Electrochemical Series",
          "Cl⁻ is lower than OH⁻ in the Electrochemical Series",
          "Na⁺ pushes OH⁻ away from the anode",
          "Graphite reacts with water to make chlorine"
        ],
        zh: [
          "Cl⁻ 濃度極高，超越了電化學序的優先順序",
          "Cl⁻ 在電化學序中的位置比 OH⁻ 更低",
          "Na⁺ 把 OH⁻ 推離了陽極",
          "石墨電極會與水反應產生氯氣"
        ]
      },
      correct: 0,
      hint: {
        en: "Try sliding the concentration bar in the Cell Lab from Dilute to Concentrated on NaCl(aq)!",
        zh: "試著在「模擬電解池」把 NaCl(aq) 的濃度滑桿由稀拖到濃，觀察陽極附近的離子數量！"
      },
      explain: {
        en: "Even though OH⁻ is easier to discharge in dilute solution, high [Cl⁻] crowds the anode surface so Cl⁻ discharges preferentially.",
        zh: "雖然在稀溶液中 OH⁻ 較容易放電，但當 Cl⁻ 濃度極高時，大量 Cl⁻ 包圍陽極，使 Cl⁻ 優先氧化生成 Cl₂。"
      }
    },
    {
      topic: { en: "Electrode Material", zh: "電極材料" },
      question: {
        en: "In CuSO₄(aq) with copper electrodes, why does the blue colour of the solution stay unchanged?",
        zh: "使用銅電極電解硫酸銅溶液時，為什麼溶液的藍色會維持不變？"
      },
      options: {
        en: [
          "The copper anode dissolves to replace Cu²⁺ at the exact same rate it plates at the cathode",
          "No reaction happens when copper electrodes are used",
          "SO₄²⁻ turns into blue copper ions at the anode",
          "Water turns blue during electrolysis"
        ],
        zh: [
          "銅陽極溶解補充 Cu²⁺ 的速率，剛好等於陰極析出 Cu²⁺ 的速率",
          "使用銅電極時不會發生任何電解反應",
          "SO₄²⁻ 在陽極會變成藍色的銅離子",
          "水在電解時會變成藍色"
        ]
      },
      correct: 0,
      hint: {
        en: "Compare the number of electrons in Cu²⁺ + 2e⁻ → Cu and Cu → Cu²⁺ + 2e⁻.",
        zh: "比較陰極 Cu²⁺ + 2e⁻ → Cu 與陽極 Cu → Cu²⁺ + 2e⁻ 所轉移的電子數！"
      },
      explain: {
        en: "For every 2 electrons, 1 Cu²⁺ plates onto the cathode and 1 Cu atom dissolves from the anode as Cu²⁺, so [Cu²⁺] remains constant.",
        zh: "每轉移 2 個電子，陰極消耗 1 個 Cu²⁺，陽極同時溶解補充 1 個 Cu²⁺，因此溶液中 [Cu²⁺] 濃度不變！"
      }
    },
    {
      topic: { en: "Balancing Electrolysis", zh: "電子平衡" },
      question: {
        en: "In electrolysis of dilute H₂SO₄(aq), why is the volume of H₂ twice the volume of O₂?",
        zh: "電解稀硫酸時，為什麼陰極產生的 H₂ 體積總是陽極 O₂ 體積的兩倍？"
      },
      options: {
        en: [
          "Producing 1 O₂ releases 4 e⁻, which produces 2 H₂ (2 e⁻ each) at the cathode",
          "H₂ molecules are twice as heavy as O₂ molecules",
          "Sulfuric acid contains twice as much oxygen as hydrogen",
          "O₂ dissolves completely in dilute acid"
        ],
        zh: [
          "生成 1 個 O₂ 會釋出 4 個 e⁻，這些電子剛好在陰極生成 2 個 H₂（每個需 2 個 e⁻）",
          "氫氣分子的質量是氧氣分子的兩倍",
          "硫酸分子中的氧原子是氫原子的兩倍",
          "氧氣完全溶解在稀硫酸中"
        ]
      },
      correct: 0,
      hint: {
        en: "Check the Balance Electrons tab: 2H⁺ + 2e⁻ → H₂ versus 4OH⁻ → O₂ + 2H₂O + 4e⁻.",
        zh: "到「電子與方程式平衡」比較 2H⁺ + 2e⁻ → H₂ 與 4OH⁻ → O₂ + 2H₂O + 4e⁻ 的電子數！"
      },
      explain: {
        en: "Because electrons gained must equal electrons lost (4 e⁻), the cathode half-equation must be multiplied by 2: 2H₂O → 2H₂ + O₂.",
        zh: "因為得失電子數必須相等（共 4 個 e⁻），陰極半反應必須乘以 2，得到 2H₂O → 2H₂ + O₂。"
      }
    },
    {
      topic: { en: "Balancing Molten Al₂O₃", zh: "熔融氧化鋁平衡" },
      question: {
        en: "When balancing Al³⁺ + 3e⁻ → Al and 2O²⁻ → O₂ + 4e⁻, how many electrons are exchanged in the balanced equation?",
        zh: "平衡 Al³⁺ + 3e⁻ → Al 與 2O²⁻ → O₂ + 4e⁻ 時，兩極共轉移了多少個電子？"
      },
      options: {
        en: ["12 electrons (4 Al and 3 O₂)", "7 electrons (1 Al and 1 O₂)", "6 electrons (2 Al and 2 O₂)", "4 electrons (1 Al and 1 O₂)"],
        zh: ["12 個電子（4 個 Al 與 3 個 O₂）", "7 個電子（1 個 Al 與 1 個 O₂）", "6 個電子（2 個 Al 與 2 個 O₂）", "4 個電子（1 個 Al 與 1 個 O₂）"]
      },
      correct: 0,
      hint: {
        en: "Find the least common multiple (LCM) of 3 and 4!",
        zh: "找找看 3 與 4 的最小公倍數是多少！"
      },
      explain: {
        en: "LCM(3, 4) = 12! Multiply the cathode by 4 and the anode by 3 to get 4Al³⁺ + 6O²⁻ → 4Al + 3O₂.",
        zh: "3 和 4 的最小公倍數是 12！陰極乘 4、陽極乘 3，即得 4Al³⁺ + 6O²⁻ → 4Al + 3O₂。"
      }
    },
    {
      topic: { en: "Concentrated Sulfates", zh: "濃硫酸鹽不會逆轉" },
      question: {
        en: "If you use concentrated CuSO₄(aq) with graphite electrodes, does SO₄²⁻ discharge at the anode?",
        zh: "如果用石墨電極電解「濃」硫酸銅溶液，SO₄²⁻ 會在陽極放電嗎？"
      },
      options: {
        en: [
          "No — SO₄²⁻ and NO₃⁻ never discharge in aqueous solution; OH⁻ still forms O₂(g)",
          "Yes — concentrated SO₄²⁻ always forms SO₂(g)",
          "Yes — Cu²⁺ moves to the anode instead",
          "No — nothing happens at the anode"
        ],
        zh: [
          "不會 — SO₄²⁻ 和 NO₃⁻ 在水溶液中永不放電，仍由 OH⁻ 產生 O₂(g)",
          "會 — 濃 SO₄²⁻ 會放電產生 SO₂(g)",
          "會 — Cu²⁺ 會改為移向陽極",
          "不會 — 陽極不會發生任何反應"
        ]
      },
      correct: 0,
      hint: {
        en: "Concentration effect only flips halides (Cl⁻, Br⁻, I⁻), not polyatomic oxoanions like SO₄²⁻ or NO₃⁻.",
        zh: "濃度效應只適用於鹵離子（Cl⁻、Br⁻、I⁻），不適用於 SO₄²⁻ 或 NO₃⁻。"
      },
      explain: {
        en: "Polyatomic ions like SO₄²⁻ and NO₃⁻ are far too stable to oxidize in aqueous electrolysis. Only halides show the concentration override!",
        zh: "SO₄²⁻ 與 NO₃⁻ 等多原子含氧陰離子非常穩定，即使在高濃度下也不會在水溶液中放電，仍由 OH⁻ 生成氧氣。"
      }
    }
  ];

  return {
    CATION_ECS,
    ANION_ECS,
    PRESETS,
    BALANCE_SCENARIOS,
    QUIZ_QUESTIONS,
    analyzeCell
  };
})();
