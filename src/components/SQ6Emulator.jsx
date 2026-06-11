import React, { useState, useRef, useEffect, useCallback } from "react";

/* ============================================================
   ÉMULATEUR ALLEN & HEATH SQ-6 — version fidèle
   Reproduit la surface réelle : 24+1 faders motorisés, 6 layers,
   Mix Select (LR + 12 mix) avec les étiquettes de VOTRE console,
   sends on faders, contrôles physiques dédiés qui suivent le Sel,
   écran 7" (Processing/Routing/Meters/FX/Scenes/Setup),
   metering chromatique, touches Soft (Mute Groups), scènes.
   ============================================================ */

const ACC = "#19c2c9";          // liseré turquoise A&H
const PANEL = "#141517";        // surface noire
const PANEL2 = "#1b1d20";
const EDGE = "#2a2d31";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const logMap = (v, lo, hi) => lo * Math.pow(hi / lo, clamp(v, 0, 1));
const invLog = (f, lo, hi) => Math.log(f / lo) / Math.log(hi / lo);

// position de fader (0..1) -> dB, échelle SQ : +10 en haut, unity à ~0.857
const posToDb = (p) => (p <= 0.012 ? -Infinity : p * 70 - 60);
const dbToPos = (db) => clamp((db + 60) / 70, 0, 1);
const fmtDb = (db) =>
  db === -Infinity ? "-∞" : (db > 0 ? "+" : "") + db.toFixed(1);
const fmtHz = (f) => (f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 1 : 2) + "k" : Math.round(f) + "");

// ---------- configuration de VOTRE console (d'après les photos) ----------
const MIXES = [
  { n: 1, name: "DRUMS", grp: "RETOUR", type: "AUX" },
  { n: 2, name: "PIANO", grp: "RETOUR", type: "AUX" },
  { n: 3, name: "VOIX", grp: "RETOUR", type: "AUX" },
  { n: 4, name: "CHAIRE", grp: "RETOUR", type: "AUX" },
  { n: 5, name: "SUB", grp: "", type: "AUX" },
  { n: 6, name: "MIX 6", grp: "", type: "AUX" },
  { n: 7, name: "BASSE", grp: "", type: "AUX" },
  { n: 8, name: "GTR", grp: "", type: "AUX" },
  { n: 9, name: "CHŒUR", grp: "GROUPE", type: "GRP" },
  { n: 10, name: "PIANO", grp: "GROUPE", type: "GRP" },
  { n: 11, name: "GRP 11", grp: "GROUPE", type: "GRP" },
  { n: 12, name: "GRP 12", grp: "GROUPE", type: "GRP" },
];

const CH_NAMES = [
  ["Kick", "#e74c3c"], ["Snare", "#e74c3c"], ["HiHat", "#e74c3c"],
  ["Tom 1", "#e74c3c"], ["Tom 2", "#e74c3c"], ["OH G", "#e67e22"],
  ["OH D", "#e67e22"], ["Basse", "#8e44ad"], ["GTR El", "#27ae60"],
  ["GTR Ac", "#27ae60"], ["Piano G", "#2980b9"], ["Piano D", "#2980b9"],
  ["Clavier", "#2980b9"], ["Vx Lead", "#f1c40f"], ["Voix 2", "#f1c40f"],
  ["Chœur 1", "#f39c12"], ["Chœur 2", "#f39c12"], ["Chœur 3", "#f39c12"],
  ["Chaire", "#ecf0f1"], ["Pupitre", "#ecf0f1"], ["HF 1", "#1abc9c"],
  ["HF 2", "#1abc9c"], ["PC L", "#95a5a6"], ["PC R", "#95a5a6"],
];

const mkEq = () => ([
  { on: true, type: "lshelf", gain: 0, f: 100, q: 0.9 },
  { on: true, type: "bell", gain: 0, f: 400, q: 1.2 },
  { on: true, type: "bell", gain: 0, f: 2500, q: 1.2 },
  { on: true, type: "hshelf", gain: 0, f: 8000, q: 0.9 },
]);

const mkChan = (i) => {
  const named = i < 24;
  return {
    id: i,
    name: named ? CH_NAMES[i][0] : "CH " + (i + 1),
    color: named ? CH_NAMES[i][1] : "#566066",
    gain: named ? 28 + (i % 5) * 4 : 20,
    pad: false, p48: [13, 14, 15, 16, 17, 18, 19].includes(i),
    pol: false,
    hpfOn: i >= 5 && i <= 21, hpfF: i >= 13 ? 120 : 80,
    gate: { on: i <= 4, thr: -35, range: 30, att: 1, hold: 100, rel: 200 },
    comp: { on: [0, 1, 7, 13, 14].includes(i), thr: -18, ratio: 3, att: 10, rel: 200, gain: 2 },
    eq: mkEq(),
    pan: 0,                                   // -1..+1
    fader: named ? dbToPos(i >= 22 ? -12 : -5 + (i % 4) * 2) : 0,
    sends: MIXES.map((m) => (m.type === "AUX" ? dbToPos(-20) : 0)), // GRP = on/off
    grpOn: MIXES.map((m) => m.type === "GRP" && false),
    toLR: true,
    mute: !named, pafl: false,
    mg: [i <= 7, i >= 13 && i <= 17, false, false], // mute groups 1-4
  };
};

// motif de signal "réaliste" par canal (impulsions batterie, nappes, voix…)
const sigPattern = (i, t) => {
  if (i > 23) return 0;
  if (i <= 4) { // batterie : impulsions
    const rate = [2.1, 2.1, 4.2, 0.9, 0.7][i];
    const ph = (t * rate + i * 0.7) % 1;
    return Math.max(0, 1 - ph * 6) * (0.75 + 0.25 * Math.sin(t * 0.4 + i));
  }
  if (i <= 6) return 0.35 + 0.3 * Math.abs(Math.sin(t * 5 + i)); // OH
  if (i === 7) { const ph = (t * 1.05) % 0.5; return 0.55 + 0.3 * Math.max(0, 1 - ph * 5); } // basse
  if (i <= 12) return 0.4 + 0.25 * Math.sin(t * 1.3 + i * 2) + 0.1 * Math.sin(t * 7 + i); // harmonie
  if (i <= 17) { // voix : phrases
    const phrase = Math.sin(t * 0.5 + i * 1.3) > -0.2 ? 1 : 0;
    return phrase * (0.5 + 0.3 * Math.abs(Math.sin(t * 6 + i * 3)));
  }
  if (i <= 19) return Math.sin(t * 0.3 + i) > 0.55 ? 0.6 : 0.03; // chaire/pupitre
  if (i <= 21) return Math.sin(t * 0.42 + i * 2) > 0.5 ? 0.55 : 0.02; // HF
  return 0.18 + 0.1 * Math.sin(t * 0.8 + i); // PC
};

// courbe PEQ pour l'écran
const eqDbAt = (f, ch) => {
  let db = 0;
  if (ch.hpfOn) db -= 10 * Math.log10(1 + Math.pow(ch.hpfF / f, 4));
  for (const b of ch.eq) {
    if (!b.on) continue;
    const x = Math.log2(f / b.f);
    if (b.type === "bell") db += b.gain * Math.exp(-0.5 * Math.pow(x * b.q * 1.44, 2));
    else if (b.type === "lshelf") db += b.gain / (1 + Math.exp(x * 2.2));
    else db += b.gain / (1 + Math.exp(-x * 2.2));
  }
  return db;
};

// couleur chromatique (metering breveté SQ) : vert -> ambre -> rouge
const chroma = (db) => {
  if (db < -45) return "#0a2a12";
  if (db < -30) return "#1e8f3a";
  if (db < -18) return "#3fd45f";
  if (db < -9) return "#d4c83f";
  if (db < -3) return "#e8932a";
  return "#e83a2a";
};

/* ---------------- composants de base ---------------- */

function Knob({ v, onChange, label, sub, size = 40, accent = "#cfd3d6", led, onDouble }) {
  const ref = useRef(null);
  const drag = (e) => {
    e.preventDefault();
    const startY = (e.touches ? e.touches[0].clientY : e.clientY);
    const startV = v;
    const move = (ev) => {
      const y = ev.touches ? ev.touches[0].clientY : ev.clientY;
      onChange(clamp(startV + (startY - y) / 150, 0, 1));
    };
    const up = () => {
      window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", move); window.removeEventListener("touchend", up);
    };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move, { passive: false }); window.addEventListener("touchend", up);
  };
  const a = -135 + v * 270;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, userSelect: "none" }}>
      <svg ref={ref} width={size} height={size} viewBox="0 0 48 48"
        style={{ cursor: "ns-resize", touchAction: "none" }}
        onMouseDown={drag} onTouchStart={drag} onDoubleClick={onDouble}>
        <circle cx="24" cy="24" r="21" fill="#0c0d0e" stroke="#3a3e43" strokeWidth="1.5" />
        <circle cx="24" cy="24" r="16" fill="#1d2023" stroke="#000" strokeWidth="1" />
        {[...Array(11)].map((_, i) => {
          const ang = (-135 + i * 27) * Math.PI / 180;
          return <line key={i} x1={24 + Math.sin(ang) * 19} y1={24 - Math.cos(ang) * 19}
            x2={24 + Math.sin(ang) * 21.5} y2={24 - Math.cos(ang) * 21.5} stroke="#4a4f55" strokeWidth="1" />;
        })}
        <g transform={`rotate(${a} 24 24)`}>
          <line x1="24" y1="24" x2="24" y2="9" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        </g>
        {led && <circle cx="40" cy="8" r="3" fill={led} />}
      </svg>
      {label && <div style={{ fontSize: 8, color: "#aeb4b9", letterSpacing: 0.5, textAlign: "center", lineHeight: 1.1 }}>
        {label}{sub && <div style={{ color: ACC, fontSize: 8 }}>{sub}</div>}
      </div>}
    </div>
  );
}

function VFader({ v, onChange, height = 190, motor }) {
  const trackRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const set = (clientY) => {
    const r = trackRef.current.getBoundingClientRect();
    onChange(clamp(1 - (clientY - r.top) / r.height, 0, 1));
  };
  const down = (e) => {
    e.preventDefault(); setDrag(true);
    set(e.touches ? e.touches[0].clientY : e.clientY);
    const move = (ev) => set(ev.touches ? ev.touches[0].clientY : ev.clientY);
    const up = () => {
      setDrag(false);
      window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", move); window.removeEventListener("touchend", up);
    };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move, { passive: false }); window.addEventListener("touchend", up);
  };
  const marks = [[10, "10"], [5, "5"], [0, "0"], [-5, "5"], [-10, "10"], [-20, "20"], [-30, "30"], [-40, "40"], [-Infinity, "∞"]];
  return (
    <div style={{ position: "relative", height, width: 46, userSelect: "none" }}>
      {marks.map(([db, lab], i) => {
        const p = db === -Infinity ? 0 : dbToPos(db);
        return <div key={i} style={{
          position: "absolute", right: 34, top: (1 - p) * (height - 26) + 4,
          fontSize: 7, color: "#8a9096", width: 14, textAlign: "right"
        }}>{lab}</div>;
      })}
      <div ref={trackRef} onMouseDown={down} onTouchStart={down}
        style={{
          position: "absolute", left: 18, top: 0, bottom: 0, width: 8,
          background: "linear-gradient(90deg,#000,#16181a,#000)",
          borderRadius: 2, border: "1px solid #2e3236", cursor: "pointer", touchAction: "none"
        }}>
        <div style={{
          position: "absolute", left: -9, width: 24, height: 38,
          top: `calc(${(1 - v) * 100}% - 19px)`,
          transition: drag || !motor ? "none" : "top .35s cubic-bezier(.2,.8,.3,1)",
          background: "linear-gradient(180deg,#e8eaec 0%,#b9bdc1 18%,#8e9398 46%,#666b70 50%,#9aa0a5 54%,#c9cdd1 84%,#f2f4f5 100%)",
          borderRadius: 3, border: "1px solid #2b2e31", boxShadow: "0 3px 6px rgba(0,0,0,.6)"
        }}>
          <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, background: "#1c1e20" }} />
        </div>
      </div>
    </div>
  );
}

function Led({ on, color = "#e8332a", size = 7 }) {
  return <span style={{
    display: "inline-block", width: size, height: size, borderRadius: "50%",
    background: on ? color : "#26292c", boxShadow: on ? `0 0 6px ${color}` : "inset 0 1px 2px #000",
    border: "1px solid #000"
  }} />;
}

function Btn({ on, color = "#d6d9db", litColor, children, onClick, w = 34, h = 18, fs = 8 }) {
  const lit = on && litColor;
  return (
    <button onClick={onClick} style={{
      width: w, height: h, borderRadius: 3, cursor: "pointer",
      border: "1px solid #000", fontSize: fs, fontWeight: 600, letterSpacing: 0.3,
      color: lit ? "#fff" : "#26282a",
      background: lit
        ? `radial-gradient(circle at 50% 35%, ${litColor}, ${litColor}cc)`
        : `linear-gradient(180deg, ${color}, #9fa3a7)`,
      boxShadow: lit ? `0 0 8px ${litColor}99` : "0 2px 3px rgba(0,0,0,.5)",
    }}>{children}</button>
  );
}

function LcdStrip({ text, sub, color, sends }) {
  return (
    <div style={{
      width: 56, height: 30, borderRadius: 2, border: "1px solid #000",
      background: sends ? "#0d2f45" : "#11210f",
      boxShadow: "inset 0 0 8px rgba(0,0,0,.8)",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      overflow: "hidden"
    }}>
      <div style={{ width: "100%", height: 4, background: color }} />
      <div style={{
        flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        fontFamily: "'Lucida Console',monospace", fontSize: 9,
        color: sends ? "#7fd4ff" : "#9fe87f", textShadow: "0 0 4px currentColor", lineHeight: 1.1
      }}>
        <div>{text}</div>
        {sub && <div style={{ fontSize: 7, opacity: 0.85 }}>{sub}</div>}
      </div>
    </div>
  );
}

function MainMeter({ l, r }) {
  const segs = [12, 9, 6, 3, 0, -3, -6, -9, -12, -18, -24, -30];
  const col = (db) => db >= 6 ? "#e8332a" : db >= 0 ? "#e8932a" : "#3fd45f";
  const bar = (lvl) => segs.map((s, i) =>
    <div key={i} style={{
      width: 10, height: 5, marginBottom: 2, borderRadius: 1,
      background: lvl >= s ? col(s) : "#22262a",
      boxShadow: lvl >= s ? `0 0 4px ${col(s)}` : "none"
    }} />);
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "flex-start" }}>
      <div style={{ display: "flex", flexDirection: "column", marginRight: 2 }}>
        {segs.map((s, i) => <div key={i} style={{ fontSize: 6, color: "#8a9096", height: 7, lineHeight: "5px", textAlign: "right", width: 14 }}>{s > 0 ? "+" + s : s}</div>)}
      </div>
      <div>{bar(l)}</div>
      <div>{bar(r)}</div>
    </div>
  );
}

/* ---------------- écran tactile 7" ---------------- */

function EqGraph({ ch, band, w = 330, h = 120 }) {
  const pts = [];
  for (let i = 0; i <= 100; i++) {
    const f = logMap(i / 100, 20, 20000);
    const db = clamp(eqDbAt(f, ch), -16, 16);
    pts.push(`${(i / 100) * w},${h / 2 - (db / 16) * (h / 2 - 6)}`);
  }
  const bandCols = ["#e8932a", "#3fd45f", "#3fa8e8", "#c43fe8"];
  return (
    <svg width={w} height={h} style={{ background: "#0a1218", borderRadius: 4, border: "1px solid #1f3340" }}>
      {[100, 1000, 10000].map((f) => (
        <line key={f} x1={invLog(f, 20, 20000) * w} y1={0} x2={invLog(f, 20, 20000) * w} y2={h} stroke="#15222c" />
      ))}
      {[-12, -6, 0, 6, 12].map((d) => (
        <line key={d} x1={0} y1={h / 2 - (d / 16) * (h / 2 - 6)} x2={w} y2={h / 2 - (d / 16) * (h / 2 - 6)}
          stroke={d === 0 ? "#27414f" : "#15222c"} />
      ))}
      {ch.eq.map((b, i) => (
        <circle key={i} cx={invLog(b.f, 20, 20000) * w}
          cy={h / 2 - (clamp(b.gain, -16, 16) / 16) * (h / 2 - 6)} r={i === band ? 6 : 4}
          fill={b.on ? bandCols[i] : "#3a444c"} stroke={i === band ? "#fff" : "none"} />
      ))}
      <polyline points={pts.join(" ")} fill="none" stroke={ACC} strokeWidth="2" />
      {[["100", 100], ["1k", 1000], ["10k", 10000]].map(([t, f]) => (
        <text key={t} x={invLog(f, 20, 20000) * w + 3} y={h - 4} fontSize="8" fill="#5d7280">{t}</text>
      ))}
    </svg>
  );
}

function ScreenBlock({ title, on, onToggle, children, grow }) {
  return (
    <div style={{ background: "#10181f", border: "1px solid #21333f", borderRadius: 4, padding: 6, flex: grow ? 1 : "none" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 9, fontWeight: 700, color: ACC, letterSpacing: 1 }}>{title}</span>
        {onToggle && <button onClick={onToggle} style={{
          fontSize: 8, padding: "1px 8px", borderRadius: 2, border: "1px solid #000", cursor: "pointer",
          background: on ? "#2ecc71" : "#3a4148", color: on ? "#06270f" : "#aab", fontWeight: 700
        }}>{on ? "IN" : "OUT"}</button>}
      </div>
      {children}
    </div>
  );
}

function Param({ label, value, onInc, onDec }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 7, color: "#7d8a94" }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 2, justifyContent: "center" }}>
        <button onClick={onDec} style={pmBtn}>−</button>
        <div style={{ fontSize: 9, color: "#dfe6ea", minWidth: 42, fontFamily: "monospace" }}>{value}</div>
        <button onClick={onInc} style={pmBtn}>+</button>
      </div>
    </div>
  );
}
const pmBtn = { width: 14, height: 14, fontSize: 9, lineHeight: "10px", borderRadius: 2, border: "1px solid #000", background: "#2c3338", color: "#cfd6da", cursor: "pointer", padding: 0 };

/* ---------------- composant principal ---------------- */

export default function SQ6Emulator() {
  const [chans, setChans] = useState(() => [...Array(48)].map((_, i) => mkChan(i)));
  const [mixes, setMixes] = useState(() => MIXES.map((m) => ({ ...m, master: dbToPos(0), mute: false })));
  const [lrMaster, setLrMaster] = useState(dbToPos(0));
  const [selMix, setSelMix] = useState("LR");      // "LR" ou index 0..11
  const [sel, setSel] = useState(13);              // canal sélectionné (Vx Lead)
  const [layer, setLayer] = useState(0);           // 0..5 = A..F
  const [tab, setTab] = useState("PROCESSING");
  const [eqBand, setEqBand] = useState(2);
  const [muteGrp, setMuteGrp] = useState([false, false, false, false]);
  const [scenes, setScenes] = useState([{ name: "Culte dimanche", data: null }, ...Array(4).fill(0).map((_, i) => ({ name: "Scène " + (i + 2), data: null }))]);
  const [talk, setTalk] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [tick, setTick] = useState(0);
  const levels = useRef(new Float32Array(48).fill(-90));
  const lr = useRef([-90, -90]);

  // moteur de "signal" : anime les meters ~30 fps
  useEffect(() => {
    let raf, last = 0;
    const loop = (ts) => {
      if (ts - last > 33) {
        last = ts;
        const t = ts / 1000;
        let mL = -90, mR = -90;
        setChans((cs) => { // lecture seule, pas de mutation
          for (let i = 0; i < 48; i++) {
            const c = cs[i];
            let s = sigPattern(i, t) * (0.85 + Math.random() * 0.3);
            let db = s <= 0.001 ? -90 : -52 + 46 * s + (c.gain - 28) * 0.35 - (c.pad ? 6 : 0);
            if (c.gate.on && db < c.gate.thr) db -= c.gate.range * 0.8;
            if (c.comp.on && db > c.comp.thr) db = c.comp.thr + (db - c.comp.thr) / c.comp.ratio + c.comp.gain;
            levels.current[i] = db;
            const effMute = c.mute || c.mg.some((g, k) => g && muteGrp[k]);
            if (!effMute && c.toLR) {
              const post = db + posToDb(c.fader);
              if (post > -80) {
                mL = Math.max(mL, post + (c.pan > 0 ? -c.pan * 6 : 0));
                mR = Math.max(mR, post + (c.pan < 0 ? c.pan * 6 : 0));
              }
            }
          }
          return cs;
        });
        lr.current = [mL + posToDb(lrMaster), mR + posToDb(lrMaster)];
        setTick((x) => x + 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [lrMaster, muteGrp]);

  const upCh = (i, patch) => setChans((cs) => cs.map((c, k) => (k === i ? { ...c, ...(typeof patch === "function" ? patch(c) : patch) } : c)));
  const upEq = (i, bi, patch) => upCh(i, (c) => ({ eq: c.eq.map((b, k) => (k === bi ? { ...b, ...patch } : b)) }));

  const ch = chans[sel];
  const mixIdx = selMix === "LR" ? null : selMix;
  const onSends = mixIdx !== null;
  const curMixIsGrp = onSends && mixes[mixIdx].type === "GRP";

  // bande visible selon le layer
  const stripIds = layer === 0 ? [...Array(24)].map((_, i) => i)
    : layer === 1 ? [...Array(24)].map((_, i) => i + 24)
      : null;

  const paflActive = chans.some((c) => c.pafl);
  const paflCh = chans.findIndex((c) => c.pafl);

  const saveScene = (i) => setScenes((s) => s.map((sc, k) => k === i ? { ...sc, data: JSON.stringify({ chans, mixes, lrMaster }) } : sc));
  const recallScene = (i) => {
    const d = scenes[i].data; if (!d) return;
    const o = JSON.parse(d); setChans(o.chans); setMixes(o.mixes); setLrMaster(o.lrMaster);
  };

  /* ------- tranche de canal ------- */
  const Strip = ({ i }) => {
    const c = chans[i];
    const db = levels.current[i];
    const effMute = c.mute || c.mg.some((g, k) => g && muteGrp[k]);
    const fv = onSends ? (curMixIsGrp ? (c.grpOn[mixIdx] ? 1 : 0) : c.sends[mixIdx]) : c.fader;
    return (
      <div style={{
        width: 60, padding: "4px 2px", display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
        background: sel === i ? "#1d2227" : "transparent", borderRadius: 4,
        borderLeft: "1px solid #232629"
      }}>
        <LcdStrip text={c.name} color={c.color} sends={onSends}
          sub={onSends ? "→" + mixes[mixIdx].name : fmtDb(posToDb(c.fader)) + "dB"} />
        <Btn on={effMute} litColor="#e8332a" w={40} h={16} onClick={() => upCh(i, { mute: !c.mute })}>Mute</Btn>
        <Btn on={sel === i} litColor="#19c98a" w={40} h={15} color="#bfe8d8" onClick={() => setSel(i)}>Sel</Btn>
        <Btn on={c.pafl} litColor="#c9bb19" w={40} h={15} color="#c9ccce" onClick={() => upCh(i, { pafl: !c.pafl })}>PAFL</Btn>
        <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
          <span style={{ fontSize: 6, color: "#8a9096" }}>Pk</span>
          <Led on={db > -4} size={6} />
          <span style={{
            display: "inline-block", width: 8, height: 8, borderRadius: 2,
            background: effMute ? "#26292c" : chroma(db),
            boxShadow: !effMute && db > -45 ? `0 0 5px ${chroma(db)}` : "none", border: "1px solid #000"
          }} />
        </div>
        {curMixIsGrp ? (
          <div style={{ height: 190, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <Btn on={c.grpOn[mixIdx]} litColor="#3fa8e8" w={44} h={26} onClick={() =>
              upCh(i, (cc) => ({ grpOn: cc.grpOn.map((g, k) => k === mixIdx ? !g : g) }))}>Assign</Btn>
            <div style={{ fontSize: 7, color: "#7d8a94", textAlign: "center" }}>vers<br />{mixes[mixIdx].name}</div>
          </div>
        ) : (
          <VFader v={fv} motor
            onChange={(v) => onSends
              ? upCh(i, (cc) => ({ sends: cc.sends.map((s, k) => k === mixIdx ? v : s) }))
              : upCh(i, { fader: v })} />
        )}
        <div style={{ fontSize: 7, color: onSends ? "#7fd4ff" : "#8a9096", fontFamily: "monospace" }}>
          {curMixIsGrp ? (c.grpOn[mixIdx] ? "ON" : "—") : fmtDb(posToDb(fv))}
        </div>
      </div>
    );
  };

  /* ------- onglets écran ------- */
  const screenBody = () => {
    if (tab === "PROCESSING") {
      const b = ch.eq[eqBand];
      return (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, width: 150 }}>
            <ScreenBlock title="PREAMP">
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <Knob v={ch.gain / 60} size={34} onChange={(v) => upCh(sel, { gain: Math.round(v * 60) })} accent={ACC} />
                <div style={{ fontSize: 9, color: "#dfe6ea", fontFamily: "monospace" }}>+{ch.gain}dB</div>
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                <Btn on={ch.p48} litColor="#e8332a" w={32} h={14} onClick={() => upCh(sel, { p48: !ch.p48 })}>48V</Btn>
                <Btn on={ch.pad} litColor="#c9bb19" w={32} h={14} onClick={() => upCh(sel, { pad: !ch.pad })}>Pad</Btn>
                <Btn on={ch.pol} litColor="#3fa8e8" w={32} h={14} onClick={() => upCh(sel, { pol: !ch.pol })}>Ø</Btn>
              </div>
            </ScreenBlock>
            <ScreenBlock title="HPF" on={ch.hpfOn} onToggle={() => upCh(sel, { hpfOn: !ch.hpfOn })}>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <Knob v={invLog(ch.hpfF, 20, 2000)} size={30} onChange={(v) => upCh(sel, { hpfF: Math.round(logMap(v, 20, 2000)) })} />
                <div style={{ fontSize: 9, color: "#dfe6ea", fontFamily: "monospace" }}>{fmtHz(ch.hpfF)}Hz</div>
              </div>
            </ScreenBlock>
            <ScreenBlock title="GATE" on={ch.gate.on} onToggle={() => upCh(sel, (c) => ({ gate: { ...c.gate, on: !c.gate.on } }))}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 }}>
                <Param label="SEUIL" value={ch.gate.thr + "dB"}
                  onInc={() => upCh(sel, (c) => ({ gate: { ...c.gate, thr: clamp(c.gate.thr + 2, -72, 18) } }))}
                  onDec={() => upCh(sel, (c) => ({ gate: { ...c.gate, thr: clamp(c.gate.thr - 2, -72, 18) } }))} />
                <Param label="RANGE" value={ch.gate.range + "dB"}
                  onInc={() => upCh(sel, (c) => ({ gate: { ...c.gate, range: clamp(c.gate.range + 5, 0, 60) } }))}
                  onDec={() => upCh(sel, (c) => ({ gate: { ...c.gate, range: clamp(c.gate.range - 5, 0, 60) } }))} />
              </div>
            </ScreenBlock>
          </div>
          <div style={{ flex: 1, minWidth: 340 }}>
            <ScreenBlock title={"PEQ — " + ["LF", "LM", "HM", "HF"][eqBand]} on={b.on} onToggle={() => upEq(sel, eqBand, { on: !b.on })}>
              <EqGraph ch={ch} band={eqBand} />
              <div style={{ display: "flex", gap: 4, margin: "5px 0" }}>
                {["LF", "LM", "HM", "HF"].map((n, i) => (
                  <Btn key={n} on={eqBand === i} litColor={["#e8932a", "#3fd45f", "#3fa8e8", "#c43fe8"][i]} w={36} h={15}
                    onClick={() => setEqBand(i)}>{n}</Btn>
                ))}
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <Knob v={(b.gain + 15) / 30} label="GAIN" sub={fmtDb(b.gain)} size={36} accent="#e8932a"
                  onChange={(v) => upEq(sel, eqBand, { gain: Math.round((v * 30 - 15) * 2) / 2 })}
                  onDouble={() => upEq(sel, eqBand, { gain: 0 })} />
                <Knob v={invLog(b.f, 20, 20000)} label="FREQ" sub={fmtHz(b.f) + "Hz"} size={36} accent="#3fd45f"
                  onChange={(v) => upEq(sel, eqBand, { f: Math.round(logMap(v, 20, 20000)) })} />
                <Knob v={(b.q - 0.3) / 8.7} label="WIDTH" sub={"Q " + b.q.toFixed(1)} size={36} accent="#3fa8e8"
                  onChange={(v) => upEq(sel, eqBand, { q: Math.round((0.3 + v * 8.7) * 10) / 10 })} />
                {(eqBand === 0 || eqBand === 3) && (
                  <Btn on={b.type !== "bell"} litColor={ACC} w={44} h={16}
                    onClick={() => upEq(sel, eqBand, { type: b.type === "bell" ? (eqBand === 0 ? "lshelf" : "hshelf") : "bell" })}>
                    {b.type === "bell" ? "Bell" : "Shelf"}</Btn>
                )}
              </div>
            </ScreenBlock>
          </div>
          <div style={{ width: 170 }}>
            <ScreenBlock title="COMPRESSEUR" on={ch.comp.on} onToggle={() => upCh(sel, (c) => ({ comp: { ...c.comp, on: !c.comp.on } }))}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
                <Param label="SEUIL" value={ch.comp.thr + "dB"}
                  onInc={() => upCh(sel, (c) => ({ comp: { ...c.comp, thr: clamp(c.comp.thr + 2, -46, 18) } }))}
                  onDec={() => upCh(sel, (c) => ({ comp: { ...c.comp, thr: clamp(c.comp.thr - 2, -46, 18) } }))} />
                <Param label="RATIO" value={ch.comp.ratio + ":1"}
                  onInc={() => upCh(sel, (c) => ({ comp: { ...c.comp, ratio: clamp(c.comp.ratio + 1, 1, 20) } }))}
                  onDec={() => upCh(sel, (c) => ({ comp: { ...c.comp, ratio: clamp(c.comp.ratio - 1, 1, 20) } }))} />
                <Param label="ATTACK" value={ch.comp.att + "ms"}
                  onInc={() => upCh(sel, (c) => ({ comp: { ...c.comp, att: clamp(c.comp.att + 5, 0, 300) } }))}
                  onDec={() => upCh(sel, (c) => ({ comp: { ...c.comp, att: clamp(c.comp.att - 5, 0, 300) } }))} />
                <Param label="RELEASE" value={ch.comp.rel + "ms"}
                  onInc={() => upCh(sel, (c) => ({ comp: { ...c.comp, rel: clamp(c.comp.rel + 50, 50, 2000) } }))}
                  onDec={() => upCh(sel, (c) => ({ comp: { ...c.comp, rel: clamp(c.comp.rel - 50, 50, 2000) } }))} />
                <Param label="MAKE-UP" value={"+" + ch.comp.gain + "dB"}
                  onInc={() => upCh(sel, (c) => ({ comp: { ...c.comp, gain: clamp(c.comp.gain + 1, 0, 18) } }))}
                  onDec={() => upCh(sel, (c) => ({ comp: { ...c.comp, gain: clamp(c.comp.gain - 1, 0, 18) } }))} />
              </div>
              <div style={{ marginTop: 6 }}>
                <div style={{ fontSize: 7, color: "#7d8a94" }}>GR</div>
                <div style={{ height: 6, background: "#1a2026", borderRadius: 2 }}>
                  <div style={{
                    height: "100%", borderRadius: 2, background: "#e8932a",
                    width: `${ch.comp.on ? clamp(Math.max(0, levels.current[sel] - ch.comp.thr) * (1 - 1 / ch.comp.ratio) * 4, 0, 100) : 0}%`
                  }} />
                </div>
              </div>
            </ScreenBlock>
          </div>
        </div>
      );
    }
    if (tab === "ROUTING") {
      return (
        <div>
          <div style={{ fontSize: 10, color: "#9fb0bb", marginBottom: 6 }}>
            Routage de <b style={{ color: ACC }}>{ch.name}</b> — niveaux d'envoi vers chaque mix (ou assignation aux groupes)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 6 }}>
            <div style={{ background: "#10181f", border: "1px solid #21333f", borderRadius: 4, padding: 6, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: "#7d8a94" }}>Main LR</div>
              <Btn on={ch.toLR} litColor="#3fa8e8" w={44} h={20} onClick={() => upCh(sel, { toLR: !ch.toLR })}>{ch.toLR ? "ON" : "OFF"}</Btn>
            </div>
            {mixes.map((m, mi) => (
              <div key={mi} style={{ background: "#10181f", border: "1px solid #21333f", borderRadius: 4, padding: 6, textAlign: "center" }}>
                <div style={{ fontSize: 8, color: ACC }}>{m.n}. {m.name}</div>
                {m.type === "GRP" ? (
                  <Btn on={ch.grpOn[mi]} litColor="#3fa8e8" w={44} h={18}
                    onClick={() => upCh(sel, (c) => ({ grpOn: c.grpOn.map((g, k) => k === mi ? !g : g) }))}>
                    {ch.grpOn[mi] ? "ON" : "OFF"}</Btn>
                ) : (
                  <>
                    <input type="range" min="0" max="1" step="0.01" value={ch.sends[mi]}
                      onChange={(e) => upCh(sel, (c) => ({ sends: c.sends.map((s, k) => k === mi ? +e.target.value : s) }))}
                      style={{ width: "100%", accentColor: ACC }} />
                    <div style={{ fontSize: 8, color: "#9fb0bb", fontFamily: "monospace" }}>{fmtDb(posToDb(ch.sends[mi]))}dB</div>
                  </>
                )}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 9, color: "#5d7280", marginTop: 8 }}>
            💡 Sur la vraie console : touche <b>Mix Select</b> à droite → les faders deviennent les envois vers ce mix (« sends on faders »). Essayez-le ici !
          </div>
        </div>
      );
    }
    if (tab === "METERS") {
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(24,1fr)", gap: 3 }}>
          {chans.slice(0, 24).map((c, i) => {
            const db = levels.current[i];
            return (
              <div key={i} style={{ textAlign: "center" }}>
                <div style={{ height: 70, width: 10, margin: "0 auto", background: "#0c1318", borderRadius: 2, position: "relative", overflow: "hidden" }}>
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0,
                    height: `${clamp((db + 60) / 66, 0, 1) * 100}%`,
                    background: `linear-gradient(180deg,#e8332a,#e8932a 18%,#3fd45f 45%)`
                  }} />
                </div>
                <div style={{ fontSize: 6, color: i === sel ? ACC : "#7d8a94", marginTop: 2 }}>{c.name}</div>
              </div>
            );
          })}
        </div>
      );
    }
    if (tab === "FX") {
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6 }}>
          {["SMR Reverb", "Stereo Tap Delay", "Gated Verb", "Symphonic Chorus"].map((fx, i) => (
            <div key={i} style={{ background: "#1a1430", border: "1px solid #3a2f60", borderRadius: 4, padding: 8 }}>
              <div style={{ fontSize: 9, color: "#b9a8f0", fontWeight: 700 }}>FX {i + 1}</div>
              <div style={{ fontSize: 11, color: "#fff", margin: "4px 0" }}>{fx}</div>
              <div style={{ fontSize: 8, color: "#8a7fb0" }}>RackExtra · retour stéréo dédié</div>
            </div>
          ))}
          <div style={{ gridColumn: "1/-1", fontSize: 9, color: "#5d7280" }}>
            La SQ-6 embarque 8 moteurs d'effets stéréo (bibliothèque RackExtra) avec retours dédiés — ils ne consomment pas de canaux d'entrée.
          </div>
        </div>
      );
    }
    if (tab === "SCENES") {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {scenes.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", background: "#10181f", border: "1px solid #21333f", borderRadius: 4, padding: "4px 8px" }}>
              <span style={{ fontSize: 9, color: "#7d8a94", width: 20 }}>{i + 1}</span>
              <span style={{ fontSize: 10, color: "#dfe6ea", flex: 1 }}>{s.name}</span>
              <span style={{ fontSize: 8, color: s.data ? "#3fd45f" : "#5d7280" }}>{s.data ? "● mémorisée" : "vide"}</span>
              <Btn w={56} h={18} onClick={() => saveScene(i)}>Store</Btn>
              <Btn w={56} h={18} on={!!s.data} litColor={ACC} onClick={() => recallScene(i)}>Recall</Btn>
            </div>
          ))}
          <div style={{ fontSize: 9, color: "#5d7280" }}>La vraie console mémorise 300 scènes par show, avec filtres de rappel et « safes ».</div>
        </div>
      );
    }
    return (
      <div style={{ fontSize: 10, color: "#9fb0bb", lineHeight: 1.6 }}>
        <b style={{ color: ACC }}>SQ-6 — points clés pour la formation :</b><br />
        • 48 canaux d'entrée, cœur FPGA XCVI 96 kHz, latence &lt; 0,7 ms<br />
        • 12 mix stéréo (Aux <i>ou</i> Groupe) + LR, 3 matrices, 8 FX stéréo<br />
        • 24 préamplis locaux + extension SLink (boîtiers de scène DX/AR/AB)<br />
        • Gain 0–60 dB, pad −20 dB, alim. 48 V — PEQ 4 bandes ±15 dB — Gate & Comp par canal<br />
        • Workflow : <b>Sel</b> = traiter un canal · <b>Mix Select</b> = envois sur faders · <b>PAFL</b> = écoute casque
      </div>
    );
  };

  /* ------- rendu ------- */
  const masterV = onSends ? mixes[mixIdx].master : lrMaster;
  return (
    <div style={{ background: "#0a0b0c", minHeight: "100vh", padding: 10, fontFamily: "'Segoe UI',system-ui,sans-serif", overflowX: "auto" }}>
      {/* Modal — plan de surface */}
      {showPlan && (
        <div onClick={() => setShowPlan(false)} style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.88)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 24,
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            background: "#141517", borderRadius: 10, padding: 20,
            border: `1px solid ${ACC}44`, maxWidth: 1100, width: "100%",
            boxShadow: "0 30px 80px rgba(0,0,0,.8)",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: ACC, letterSpacing: 2 }}>PLAN DE SURFACE — ALLEN &amp; HEATH SQ-6</span>
              <button onClick={() => setShowPlan(false)} style={{
                background: "none", border: `1px solid #2a2d31`, color: "#9ca3af",
                borderRadius: 4, padding: "3px 12px", cursor: "pointer", fontSize: 12,
              }}>Fermer ×</button>
            </div>
            <img src="/images/sq6-plan-surface.png" alt="Plan technique SQ-6"
              style={{ width: "100%", borderRadius: 6, border: "1px solid #2a2d31" }} />
            <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
              <img src="/images/sq6-angle-gauche.jpg" alt="SQ-6" style={{ width: "49%", borderRadius: 6 }} />
              <img src="/images/sq6-angle-droit.jpg" alt="SQ-6 droite" style={{ width: "49%", borderRadius: 6 }} />
            </div>
            <div style={{ marginTop: 10, fontSize: 9, color: "#5d6770", textAlign: "center" }}>
              Cliquez en dehors du cadre ou Fermer pour revenir au simulateur
            </div>
          </div>
        </div>
      )}
      <div style={{ minWidth: 1180, maxWidth: 1500, margin: "0 auto", background: PANEL, borderRadius: 10, border: `1px solid ${EDGE}`, boxShadow: "0 20px 60px rgba(0,0,0,.8)", overflow: "hidden" }}>
        {/* bandeau lumineux + logo */}
        <div style={{ height: 6, background: `linear-gradient(90deg,#0e6f74,${ACC},#0e6f74)`, boxShadow: `0 0 18px ${ACC}` }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 14px", borderBottom: `1px solid ${EDGE}` }}>
          <div style={{ fontWeight: 900, letterSpacing: 1, color: "#fff", fontSize: 14 }}>
            ALLEN<span style={{ color: "#e8332a" }}>&amp;</span>HEATH
            <span style={{ marginLeft: 12, color: ACC, fontWeight: 700, fontStyle: "italic" }}>SQ-6</span>
            <span style={{ marginLeft: 10, fontSize: 9, color: "#5d6770", fontWeight: 400 }}>Émulateur de formation · 96 kHz</span>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 8, color: "#7d8a94" }}>Mute Groups (Soft 1-4) :</span>
            {[0, 1, 2, 3].map((g) => (
              <Btn key={g} on={muteGrp[g]} litColor="#e8332a" w={46} h={18}
                onClick={() => setMuteGrp((m) => m.map((x, k) => k === g ? !x : x))}>
                {["DRUMS", "CHANT", "MG 3", "MG 4"][g]}</Btn>
            ))}
            <button onClick={() => setShowPlan(true)} style={{
              marginLeft: 8, background: "#1b1d20", border: `1px solid ${ACC}66`, color: ACC,
              borderRadius: 4, padding: "3px 10px", fontSize: 9, cursor: "pointer", fontWeight: 600, letterSpacing: 0.5,
            }}>Plan surface</button>
          </div>
        </div>

        {/* étage supérieur : contrôles physiques + écran + EQ */}
        <div style={{ display: "flex", gap: 10, padding: "8px 12px", borderBottom: `2px solid ${EDGE}`, background: PANEL2 }}>
          {/* contrôles dédiés (suivent le Sel) */}
          <div style={{ width: 150, border: `1px solid ${ACC}33`, borderRadius: 8, padding: 6 }}>
            <div style={{ fontSize: 8, color: ACC, fontWeight: 700, marginBottom: 4 }}>CONTRÔLES DÉDIÉS — {ch.name}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              <Knob v={ch.gain / 60} label="Preamp" sub={"+" + ch.gain} size={36} accent={ACC}
                onChange={(v) => upCh(sel, { gain: Math.round(v * 60) })} />
              <Knob v={invLog(ch.hpfF, 20, 2000)} label="HPF" sub={fmtHz(ch.hpfF)} size={36}
                led={ch.hpfOn ? "#3fd45f" : null}
                onChange={(v) => upCh(sel, { hpfOn: true, hpfF: Math.round(logMap(v, 20, 2000)) })} />
              <Knob v={(ch.gate.thr + 72) / 90} label="Gate" sub={ch.gate.thr + "dB"} size={36}
                led={ch.gate.on ? "#3fd45f" : null}
                onChange={(v) => upCh(sel, (c) => ({ gate: { ...c.gate, thr: Math.round(v * 90 - 72) } }))} />
              <Knob v={(ch.comp.thr + 46) / 64} label="Comp" sub={ch.comp.thr + "dB"} size={36}
                led={ch.comp.on ? "#3fd45f" : null}
                onChange={(v) => upCh(sel, (c) => ({ comp: { ...c.comp, thr: Math.round(v * 64 - 46) } }))} />
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 2 }}>
              <Knob v={(ch.pan + 1) / 2} label="Pan" sub={ch.pan === 0 ? "C" : (ch.pan < 0 ? "G" : "D") + Math.abs(Math.round(ch.pan * 50))}
                size={34} onChange={(v) => upCh(sel, { pan: Math.round((v * 2 - 1) * 20) / 20 })}
                onDouble={() => upCh(sel, { pan: 0 })} />
            </div>
          </div>

          {/* écran 7" + touches */}
          <div style={{ flex: 1 }}>
            <div style={{ background: "#06121b", border: "2px solid #000", borderRadius: 6, padding: 8, minHeight: 240, boxShadow: "inset 0 0 30px rgba(0,0,0,.9)" }}>
              {screenBody()}
            </div>
            <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
              {["PROCESSING", "ROUTING", "METERS", "FX", "SCENES", "SETUP"].map((t) => (
                <Btn key={t} on={tab === t} litColor="#19c98a" color="#bfe8d8" w={86} h={18} fs={7}
                  onClick={() => setTab(t)}>{t}</Btn>
              ))}
            </div>
          </div>

          {/* EQ physique + meters LR + Talk */}
          <div style={{ width: 200, display: "flex", gap: 8 }}>
            <div style={{ border: `1px solid ${ACC}33`, borderRadius: 8, padding: 6, flex: 1 }}>
              <div style={{ fontSize: 8, color: ACC, fontWeight: 700, marginBottom: 4 }}>EQ — {["LF", "LM", "HM", "HF"][eqBand]}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
                <Knob v={(ch.eq[eqBand].gain + 15) / 30} label="Gain" sub={fmtDb(ch.eq[eqBand].gain)} size={34} accent="#e8932a"
                  onChange={(v) => upEq(sel, eqBand, { gain: Math.round((v * 30 - 15) * 2) / 2 })}
                  onDouble={() => upEq(sel, eqBand, { gain: 0 })} />
                <Knob v={invLog(ch.eq[eqBand].f, 20, 20000)} label="Freq" sub={fmtHz(ch.eq[eqBand].f)} size={34} accent="#3fd45f"
                  onChange={(v) => upEq(sel, eqBand, { f: Math.round(logMap(v, 20, 20000)) })} />
                <Knob v={(ch.eq[eqBand].q - 0.3) / 8.7} label="Width" sub={"Q " + ch.eq[eqBand].q.toFixed(1)} size={34} accent="#3fa8e8"
                  onChange={(v) => upEq(sel, eqBand, { q: Math.round((0.3 + v * 8.7) * 10) / 10 })}
                  onDouble={() => upEq(sel, eqBand, { q: 1.2 })} />
                <div style={{ display: "flex", gap: 3 }}>
                  {["LF", "LM", "HM", "HF"].map((n, i) => (
                    <Btn key={n} on={eqBand === i} litColor={ACC} w={24} h={13} fs={7} onClick={() => setEqBand(i)}>{n}</Btn>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
              <div style={{ fontSize: 8, color: paflActive ? "#c9bb19" : "#7d8a94", fontWeight: 700 }}>
                {paflActive ? "PAFL: " + chans[paflCh].name : "MAIN LR"}
              </div>
              <MainMeter l={paflActive ? levels.current[paflCh] : lr.current[0]} r={paflActive ? levels.current[paflCh] : lr.current[1]} />
              <Btn on={talk} litColor="#e8932a" w={44} h={20} onClick={() => setTalk(!talk)}>Talk</Btn>
            </div>
          </div>
        </div>

        {/* étage inférieur : layers + 24 tranches + master + Mix Select */}
        <div style={{ display: "flex", padding: "8px 8px 12px" }}>
          {/* layers */}
          <div style={{ width: 56, display: "flex", flexDirection: "column", gap: 4, alignItems: "center", paddingTop: 36 }}>
            <div style={{ fontSize: 8, color: "#7d8a94" }}>Layers</div>
            {["A", "B", "C", "D", "E", "F"].map((L, i) => (
              <Btn key={L} on={layer === i} litColor={ACC} w={30} h={20}
                onClick={() => setLayer(i)}>{L}</Btn>
            ))}
            <div style={{ fontSize: 7, color: "#5d6770", textAlign: "center", marginTop: 6, lineHeight: 1.3 }}>
              A : CH 1-24<br />B : CH 25-48<br />C-F : (réservé)
            </div>
          </div>

          {/* tranches — groupées par 4 comme la surface réelle */}
          <div style={{ flex: 1, display: "flex", overflowX: "auto", gap: 0 }}>
            {stripIds ? (
              [0, 1, 2, 3, 4, 5].map((grp) => {
                const start = grp * 4;
                const ids = stripIds.slice(start, start + 4);
                if (!ids.length) return null;
                return (
                  <div key={grp} style={{ display: "flex", borderLeft: grp > 0 ? `2px solid #0d0f10` : "none", paddingLeft: grp > 0 ? 3 : 0, marginLeft: grp > 0 ? 3 : 0 }}>
                    {ids.map((i) => <Strip key={i} i={i} />)}
                  </div>
                );
              })
            ) : (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#5d6770", fontSize: 11 }}>
                Couche {["", "", "C", "D", "E", "F"][layer]} : FX returns / Mix masters / DCA — non simulée dans cette version
              </div>
            )}
          </div>

          {/* master */}
          <div style={{ width: 78, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, borderLeft: `2px solid ${EDGE}`, paddingLeft: 6 }}>
            <div style={{ background: ACC, color: "#06270f", fontSize: 8, fontWeight: 800, padding: "1px 10px", borderRadius: 2 }}>Master</div>
            <LcdStrip text={onSends ? mixes[mixIdx].name : "LR"} color={onSends ? "#3fa8e8" : ACC} sends={onSends}
              sub={fmtDb(posToDb(masterV)) + "dB"} />
            <Btn on={onSends ? mixes[mixIdx].mute : false} litColor="#e8332a" w={44} h={16}
              onClick={() => onSends && setMixes((ms) => ms.map((m, k) => k === mixIdx ? { ...m, mute: !m.mute } : m))}>Mute</Btn>
            <VFader v={masterV} motor height={210}
              onChange={(v) => onSends
                ? setMixes((ms) => ms.map((m, k) => k === mixIdx ? { ...m, master: v } : m))
                : setLrMaster(v)} />
            <div style={{ fontSize: 7, color: "#8a9096", fontFamily: "monospace" }}>{fmtDb(posToDb(masterV))}</div>
          </div>

          {/* Mix Select — VOS étiquettes */}
          <div style={{ width: 120, paddingLeft: 8 }}>
            <div style={{ fontSize: 9, color: "#cfd6da", fontWeight: 700, textAlign: "center", marginBottom: 4 }}>Mix Select</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <Btn on={selMix === "LR"} litColor="#2b6fe8" color="#9fc0f0" w={36} h={22} onClick={() => setSelMix("LR")}>LR</Btn>
              <span style={{ fontSize: 8, color: "#7d8a94" }}>Main</span>
            </div>
            {mixes.map((m, i) => (
              <React.Fragment key={i}>
                {m.grp && (i === 0 || mixes[i - 1].grp !== m.grp) && (
                  <div style={{
                    fontSize: 7, letterSpacing: 2, color: "#0a0b0c", background: "#d8dadc",
                    padding: "1px 4px", borderRadius: 1, margin: "5px 0 3px", textAlign: "center",
                    fontFamily: "monospace", fontWeight: 700
                  }}>{m.grp}</div>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 3 }}>
                  <span style={{ fontSize: 8, color: "#8a9096", width: 12, textAlign: "right" }}>{m.n}</span>
                  <Btn on={selMix === i} litColor="#3fa8e8" color="#8fb8d8" w={30} h={17}
                    onClick={() => setSelMix(selMix === i ? "LR" : i)}>●</Btn>
                  <span style={{
                    fontSize: 8, fontFamily: "monospace", fontWeight: 700,
                    color: "#0a0b0c", background: m.name.startsWith("MIX") || m.name.startsWith("GRP") ? "#3a3e42" : "#e8eaec",
                    padding: "1px 4px", borderRadius: 1, letterSpacing: 1
                  }}>{m.name}</span>
                </div>
              </React.Fragment>
            ))}
            <div style={{ fontSize: 7, color: "#5d7280", marginTop: 6, lineHeight: 1.4 }}>
              Touchez un mix : les faders affichent les <b>envois</b> vers ce mix (faders motorisés). Re-touchez ou LR pour revenir.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
