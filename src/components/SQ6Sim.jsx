import { useState, useRef, useEffect } from "react";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const N_CH = 16;
const CH_NAMES = ["Kick","Snare","Hi-Hat","Tom 1","Tom 2","OH G","OH D","Basse",
  "Guitare G","Guitare D","Claviers G","Claviers D","Chant Lead","Chœur 1","Chœur 2","FX Return"];
const CH_COLORS = [
  "#e74c3c","#e67e22","#2ecc71","#3498db","#9b59b6","#1abc9c","#34495e","#f39c12",
  "#27ae60","#2980b9","#8e44ad","#16a085","#c0392b","#d35400","#7f8c8d","#00adef"
];
const BD_COLORS = ["#e91e63","#00adef","#ff9800","#4caf50"];

// ─── UTILS ───────────────────────────────────────────────────────────────────
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const logMap = (v, lo, hi) => lo * Math.pow(hi / lo, v);
const invLog = (x, lo, hi) => Math.log(x / lo) / Math.log(hi / lo);
const fdrDb = v => v <= 0 ? "−∞" : v <= 0.75 ? ((v/0.75*60-60).toFixed(0))+"dB" : "+"+(((v-0.75)/0.25*10).toFixed(0))+"dB";

function eqMag(eq, hpfOn, hpfHz, f) {
  let db = 0;
  if (hpfOn) db -= 10 * Math.log10(1 + Math.pow(hpfHz / f, 4));
  for (const b of eq) {
    if (b.db === 0) continue;
    const lr = Math.log2(f / b.hz), Q = Math.max(0.1, b.q);
    if (b.typ === "peak")   db += b.db * Math.exp(-0.5 * (lr * Q * 1.44) ** 2);
    if (b.typ === "lshelf") db += b.db / (1 + Math.exp( lr * Q * 2.5));
    if (b.typ === "hshelf") db += b.db / (1 + Math.exp(-lr * Q * 2.5));
  }
  return db;
}

function mkCh(i) {
  return {
    id: i, name: CH_NAMES[i], color: CH_COLORS[i],
    fader: 0.75, pan: 0.5, mute: false, solo: false,
    phantom: i < 7, gain: 0.35, hpfOn: i >= 7, hpfHz: 80,
    eq: [
      { lbl: "LF",  typ: "lshelf", hz: 100,   db: 0, q: 0.7 },
      { lbl: "LMF", typ: "peak",   hz: 350,   db: 0, q: 1.0 },
      { lbl: "HMF", typ: "peak",   hz: 2500,  db: 0, q: 1.0 },
      { lbl: "HF",  typ: "hshelf", hz: 10000, db: 0, q: 0.7 },
    ],
    gate: { on: false, thr: -40, rng: -80, att: 1,  hld: 50,  rel: 200 },
    comp: { on: false, thr: -18, rat: 4,   att: 10, rel: 100, mkp: 0   },
    bus: { LR: true, M: false, MIX1: false, MIX2: false, MIX3: false, MIX4: false },
    meter: [0, 0],
  };
}

// ─── KNOB ────────────────────────────────────────────────────────────────────
function Knob({ val, set, lo=0, hi=1, size=36, color="#00adef", label, fmt=v=>v.toFixed(2) }) {
  const sY = useRef(0), sV = useRef(0);
  const ang = -135 + ((val - lo) / (hi - lo)) * 270;
  const r = size / 2 - 3, cx = size / 2, cy = size / 2;
  const tx = cx + r * Math.cos((ang - 90) * Math.PI / 180);
  const ty = cy + r * Math.sin((ang - 90) * Math.PI / 180);

  function onDown(e) {
    e.preventDefault();
    sY.current = e.clientY; sV.current = val;
    const mv = ev => set(clamp(sV.current + (sY.current - ev.clientY) / 120 * (hi - lo), lo, hi));
    const up = () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
  }

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:1, userSelect:"none" }}>
      <svg width={size} height={size} onMouseDown={onDown} onDoubleClick={() => set((lo+hi)/2)} style={{ cursor:"ns-resize" }}>
        <circle cx={cx} cy={cy} r={size/2-1.5} fill="#161616" stroke="#333" strokeWidth={1.5}/>
        <line x1={cx} y1={cy} x2={tx} y2={ty} stroke={color} strokeWidth={2.5} strokeLinecap="round"/>
        <circle cx={cx} cy={cy} r={1.8} fill={color}/>
      </svg>
      {label && <span style={{ fontSize:8, color:"#5a5a5a", textAlign:"center", lineHeight:"1.1" }}>{label}</span>}
      <span style={{ fontSize:8, color }}>{fmt(val)}</span>
    </div>
  );
}

// ─── FADER ───────────────────────────────────────────────────────────────────
function VFader({ val, set, h=110 }) {
  const sY = useRef(0), sV = useRef(0), drag = useRef(false);
  const ty = (1 - val) * h;

  function onDown(e) {
    e.preventDefault(); e.stopPropagation();
    drag.current = true; sY.current = e.clientY; sV.current = val;
    const mv = ev => { if (drag.current) set(clamp(sV.current - (ev.clientY - sY.current) / h, 0, 1)); };
    const up = () => { drag.current = false; window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
  }

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
      <div style={{ position:"relative", width:12, height:h, background:"#0c0c0c", borderRadius:6, border:"1px solid #222" }}>
        <div style={{ position:"absolute", left:-1, right:-1, top:h*0.25, height:1, background:"#2a2a2a" }}/>
        <div onMouseDown={onDown} onDoubleClick={() => set(0.75)} style={{
          position:"absolute", left:-6, right:-6, top:ty-7, height:14,
          background:"linear-gradient(180deg,#5a5a5a,#303030)",
          border:"1px solid #6a6a6a", borderRadius:3, cursor:"ns-resize",
          boxShadow:"0 1px 4px rgba(0,0,0,.9)"
        }}/>
      </div>
      <span style={{ fontSize:7.5, color:"#3a3a3a" }}>{fdrDb(val)}</span>
    </div>
  );
}

// ─── METER ───────────────────────────────────────────────────────────────────
function VMeter({ level, width=7, height=90 }) {
  const N = 22;
  return (
    <div style={{ display:"flex", flexDirection:"column-reverse", gap:.8, width, height }}>
      {Array.from({ length: N }, (_, k) => {
        const t = k / N, on = level > t;
        return <div key={k} style={{ flex:1, borderRadius:1, border:".5px solid #0a0a0a",
          background: on ? (t>.88?"#f44336" : t>.7?"#ff9800" : "#3ecf4f") : "#161616" }}/>;
      })}
    </div>
  );
}

// ─── EQ DISPLAY ──────────────────────────────────────────────────────────────
function EQVis({ ch }) {
  const W=490, H=112, N=280, lo=20, hi=20000;
  const fx = f => (Math.log10(f/lo) / Math.log10(hi/lo)) * W;
  const dy = db => H/2 - (db/16) * H;

  const pts = Array.from({ length: N }, (_, k) => {
    const f = lo * Math.pow(hi/lo, k/(N-1));
    return `${k===0?"M":"L"}${fx(f).toFixed(1)},${dy(eqMag(ch.eq, ch.hpfOn, ch.hpfHz, f)).toFixed(1)}`;
  });
  const path = pts.join(" ");
  const fill = path + ` L${W},${H/2} L0,${H/2} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="xMidYMid meet"
      style={{ background:"#0e0e0e", borderRadius:4, border:"1px solid #242424", display:"block" }}>
      {[100,200,500,1000,2000,5000,10000].map(f => (
        <line key={f} x1={fx(f)} y1={0} x2={fx(f)} y2={H} stroke="#1c1c1c" strokeWidth={1}/>
      ))}
      {[-12,-6,0,6,12].map(d => (
        <line key={d} x1={0} y1={dy(d)} x2={W} y2={dy(d)} stroke={d===0?"#2c2c2c":"#181818"} strokeWidth={d===0?1.5:1}/>
      ))}
      {[100,500,1000,5000,10000].map(f => (
        <text key={f} x={fx(f)} y={H-2} textAnchor="middle" fill="#2e2e2e" fontSize={8}>{f>=1000?(f/1000)+"k":f}</text>
      ))}
      {[-12,-6,0,6,12].map(d => (
        <text key={"db"+d} x={2} y={dy(d)-2} fill="#2e2e2e" fontSize={7}>{d>0?"+":""}{d}dB</text>
      ))}
      <path d={fill} fill="rgba(0,173,239,0.08)"/>
      <path d={path} fill="none" stroke="#00adef" strokeWidth={2}/>
      {ch.eq.map((b,k) => (
        <circle key={k} cx={fx(b.hz)} cy={dy(b.db)} r={5} fill={BD_COLORS[k]} stroke="rgba(255,255,255,.4)" strokeWidth={1}/>
      ))}
    </svg>
  );
}

// ─── CHANNEL STRIP ───────────────────────────────────────────────────────────
function Strip({ ch, sel, onSel, upd }) {
  return (
    <div onClick={onSel} style={{
      minWidth:52, background: sel ? "#21252b" : "#1c1c1c", borderRadius:4,
      padding:"3px 3px 4px", display:"flex", flexDirection:"column", alignItems:"center", gap:2,
      border:`1px solid ${sel ? ch.color : "#222"}`, cursor:"pointer", userSelect:"none",
      transition:"border-color .15s"
    }}>
      <div style={{ width:"100%", height:3, background:ch.color, borderRadius:"2px 2px 0 0" }}/>
      <span style={{ fontSize:7.5, color:"#888", maxWidth:48, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>
        {ch.name}
      </span>
      <div style={{ display:"flex", gap:2 }}>
        <VMeter level={ch.meter[0]} width={6} height={70}/>
        <VMeter level={ch.meter[1]} width={6} height={70}/>
      </div>
      <VFader val={ch.fader} set={v => upd({ fader: v })} h={85}/>
      <Knob val={ch.pan} set={v => upd({ pan: v })} size={24} color="#777"
        fmt={v => v<.43?"◄" : v>.57?"►" : "●"}/>
      <div style={{ display:"flex", gap:2, marginTop:1 }}>
        <button onClick={e => { e.stopPropagation(); upd({ mute: !ch.mute }); }} style={{
          background: ch.mute ? "#c0392b" : "#242424", color: ch.mute ? "#fff" : "#555",
          border:"none", borderRadius:2, padding:"1px 4px", fontSize:7.5, cursor:"pointer", fontWeight:"bold"
        }}>M</button>
        <button onClick={e => { e.stopPropagation(); upd({ solo: !ch.solo }); }} style={{
          background: ch.solo ? "#f5c518" : "#242424", color: ch.solo ? "#000" : "#555",
          border:"none", borderRadius:2, padding:"1px 4px", fontSize:7.5, cursor:"pointer", fontWeight:"bold"
        }}>S</button>
      </div>
    </div>
  );
}

// ─── TAB: PRÉAMP ─────────────────────────────────────────────────────────────
function PreampTab({ ch, upd }) {
  return (
    <div style={{ display:"flex", gap:16, flexWrap:"wrap", alignItems:"flex-start" }}>
      <div>
        <div style={{ fontSize:9, color:"#4a4a4a", marginBottom:8, letterSpacing:.8, textTransform:"uppercase" }}>Préampli</div>
        <div style={{ display:"flex", gap:12, alignItems:"flex-end" }}>
          <Knob val={ch.gain} set={v => upd({ gain: v })} size={52} color="#ff9800" label="GAIN"
            fmt={v => (v*60).toFixed(0)+"dB"}/>
          <div style={{ display:"flex", flexDirection:"column", gap:4, alignItems:"center" }}>
            <button onClick={() => upd({ phantom: !ch.phantom })} style={{
              background: ch.phantom ? "#c0392b" : "#252525", color: ch.phantom ? "#fff" : "#555",
              border:"none", borderRadius:3, padding:"5px 8px", fontSize:10, cursor:"pointer", fontWeight:"bold"
            }}>48V</button>
            <span style={{ fontSize:8, color:"#4a4a4a" }}>Phantom</span>
          </div>
        </div>
      </div>
      <div>
        <div style={{ fontSize:9, color:"#4a4a4a", marginBottom:8, letterSpacing:.8, textTransform:"uppercase" }}>Filtre Passe-Haut</div>
        <div style={{ display:"flex", gap:10, alignItems:"flex-end" }}>
          <button onClick={() => upd({ hpfOn: !ch.hpfOn })} style={{
            background: ch.hpfOn ? "#00adef" : "#252525", color: ch.hpfOn ? "#000" : "#555",
            border:"none", borderRadius:3, padding:"5px 10px", fontSize:10, cursor:"pointer", fontWeight:"bold"
          }}>HPF {ch.hpfOn ? "ON" : "OFF"}</button>
          <Knob val={invLog(ch.hpfHz, 20, 2000)} set={v => upd({ hpfHz: Math.round(logMap(v, 20, 2000)) })}
            size={44} color="#4caf50" label="FRÉQUENCE"
            fmt={() => { const f=ch.hpfHz; return f>=1000?(f/1000).toFixed(1)+"kHz":f+"Hz"; }}/>
        </div>
      </div>
      <div style={{ background:"#1a1a1a", borderRadius:4, padding:"8px 10px", fontSize:9, color:"#404040", lineHeight:1.9, flex:1, maxWidth:300 }}>
        <div style={{ color:"#606060", marginBottom:4, fontWeight:"bold" }}>💡 Conseils formation</div>
        <div>• <span style={{color:"#585858"}}>Gain</span> : ajuster jusqu'à la crête sans saturation</div>
        <div>• <span style={{color:"#585858"}}>48V</span> : nécessaire pour condensateurs et DI actives</div>
        <div>• <span style={{color:"#585858"}}>HPF</span> : activer sur voix/guitares — coupure ≥ 80Hz</div>
        <div>• Double-clic sur un bouton = réinitialiser</div>
      </div>
    </div>
  );
}

// ─── TAB: EQ ─────────────────────────────────────────────────────────────────
function EQTab({ ch, idx, updEQ }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      <EQVis ch={ch}/>
      <div style={{ display:"flex", gap:6 }}>
        {ch.eq.map((b, bi) => (
          <div key={bi} style={{ flex:1, background:"#1a1a1a", borderRadius:5, padding:"6px 4px", borderTop:`2px solid ${BD_COLORS[bi]}` }}>
            <div style={{ fontSize:9, color:BD_COLORS[bi], fontWeight:"bold", textAlign:"center", marginBottom:5 }}>{b.lbl}</div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
              <Knob val={(b.db+15)/30} set={v => updEQ(idx, bi, { db: +(v*30-15).toFixed(1) })}
                size={36} color={BD_COLORS[bi]} label="GAIN"
                fmt={v => { const d=+(v*30-15).toFixed(1); return (d>0?"+":"")+d+"dB"; }}/>
              <Knob val={invLog(b.hz, 20, 20000)} set={v => updEQ(idx, bi, { hz: Math.round(logMap(v, 20, 20000)) })}
                size={30} color="#777" label="FRÉQ"
                fmt={() => { const f=b.hz; return f>=1000?(f/1000).toFixed(1)+"k":f+"Hz"; }}/>
              {b.typ === "peak" && (
                <Knob val={invLog(b.q, 0.1, 10)} set={v => updEQ(idx, bi, { q: parseFloat(logMap(v, 0.1, 10).toFixed(2)) })}
                  size={26} color="#3a3a3a" label="Q"
                  fmt={() => b.q.toFixed(1)}/>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── TAB: DYNAMIQUES ─────────────────────────────────────────────────────────
function DynTab({ ch, idx, updDyn }) {
  return (
    <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
      {/* Gate */}
      <div style={{ flex:1, minWidth:220, background:"#1a1a1a", borderRadius:6, padding:"8px 10px", borderTop:"2px solid #9c27b0" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
          <span style={{ color:"#9c27b0", fontWeight:"bold", fontSize:11 }}>GATE / EXPANDEUR</span>
          <button onClick={() => updDyn(idx, "gate", { on: !ch.gate.on })} style={{
            background: ch.gate.on ? "#9c27b0" : "#242424", color: ch.gate.on ? "#fff" : "#555",
            border:"none", borderRadius:3, padding:"2px 8px", fontSize:9, cursor:"pointer"
          }}>{ch.gate.on ? "ON" : "OFF"}</button>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
          <Knob val={(ch.gate.thr+80)/80} set={v => updDyn(idx,"gate",{thr:+(v*80-80).toFixed(0)})}
            size={36} color="#9c27b0" label="SEUIL" fmt={v => (+(v*80-80).toFixed(0))+"dB"}/>
          <Knob val={ch.gate.att/500} set={v => updDyn(idx,"gate",{att:+(v*500).toFixed(0)})}
            size={36} color="#888" label="ATT" fmt={v => (v*500).toFixed(0)+"ms"}/>
          <Knob val={ch.gate.hld/2000} set={v => updDyn(idx,"gate",{hld:+(v*2000).toFixed(0)})}
            size={36} color="#888" label="HOLD" fmt={v => (v*2000).toFixed(0)+"ms"}/>
          <Knob val={ch.gate.rel/3000} set={v => updDyn(idx,"gate",{rel:+(v*3000).toFixed(0)})}
            size={36} color="#888" label="REL" fmt={v => (v*3000).toFixed(0)+"ms"}/>
          <Knob val={(ch.gate.rng+80)/80} set={v => updDyn(idx,"gate",{rng:+(v*80-80).toFixed(0)})}
            size={36} color="#555" label="RANGE" fmt={v => (+(v*80-80).toFixed(0))+"dB"}/>
        </div>
      </div>
      {/* Compressor */}
      <div style={{ flex:1, minWidth:220, background:"#1a1a1a", borderRadius:6, padding:"8px 10px", borderTop:"2px solid #00adef" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
          <span style={{ color:"#00adef", fontWeight:"bold", fontSize:11 }}>COMPRESSEUR</span>
          <button onClick={() => updDyn(idx, "comp", { on: !ch.comp.on })} style={{
            background: ch.comp.on ? "#00adef" : "#242424", color: ch.comp.on ? "#000" : "#555",
            border:"none", borderRadius:3, padding:"2px 8px", fontSize:9, cursor:"pointer"
          }}>{ch.comp.on ? "ON" : "OFF"}</button>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
          <Knob val={(ch.comp.thr+40)/40} set={v => updDyn(idx,"comp",{thr:+(v*40-40).toFixed(0)})}
            size={36} color="#00adef" label="SEUIL" fmt={v => (+(v*40-40).toFixed(0))+"dB"}/>
          <Knob val={(ch.comp.rat-1)/19} set={v => updDyn(idx,"comp",{rat:+(1+v*19).toFixed(1)})}
            size={36} color="#4caf50" label="RATIO" fmt={v => (1+v*19).toFixed(1)+":1"}/>
          <Knob val={ch.comp.att/200} set={v => updDyn(idx,"comp",{att:+(v*200).toFixed(0)})}
            size={36} color="#888" label="ATT" fmt={v => (v*200).toFixed(0)+"ms"}/>
          <Knob val={ch.comp.rel/3000} set={v => updDyn(idx,"comp",{rel:+(v*3000).toFixed(0)})}
            size={36} color="#888" label="REL" fmt={v => (v*3000).toFixed(0)+"ms"}/>
          <Knob val={ch.comp.mkp/20} set={v => updDyn(idx,"comp",{mkp:+(v*20).toFixed(1)})}
            size={36} color="#ff9800" label="MAKE-UP" fmt={v => "+"+(v*20).toFixed(1)+"dB"}/>
        </div>
      </div>
    </div>
  );
}

// ─── TAB: ROUTAGE ────────────────────────────────────────────────────────────
function RoutingTab({ ch, upd }) {
  return (
    <div>
      <div style={{ fontSize:9, color:"#4a4a4a", marginBottom:10, letterSpacing:.8, textTransform:"uppercase" }}>
        Routage du canal vers les bus
      </div>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
        {Object.entries(ch.bus).map(([k, v]) => (
          <button key={k} onClick={() => upd({ bus: { ...ch.bus, [k]: !v } })} style={{
            background: v ? "#00adef" : "#1c1c1c", color: v ? "#000" : "#5a5a5a",
            border:`1px solid ${v ? "#00adef" : "#2a2a2a"}`,
            borderRadius:5, padding:"8px 18px", fontSize:12, cursor:"pointer", fontWeight:"bold", minWidth:64
          }}>{k}</button>
        ))}
      </div>
      <div style={{ marginTop:14, fontSize:9, color:"#3a3a3a", lineHeight:1.9 }}>
        <div>• <span style={{color:"#4e4e4e",fontWeight:"bold"}}>LR</span> — Mix principal façade (P.A.)</div>
        <div>• <span style={{color:"#4e4e4e",fontWeight:"bold"}}>M</span> — Sortie mono centrale (sub, delay fill)</div>
        <div>• <span style={{color:"#4e4e4e",fontWeight:"bold"}}>MIX 1–4</span> — Auxiliaires : retours scène, envois FX</div>
      </div>
    </div>
  );
}

// ─── ROOT APP ────────────────────────────────────────────────────────────────
export default function SQ6Sim() {
  const [chs, setChs] = useState(() => Array.from({ length: N_CH }, (_, i) => mkCh(i)));
  const [sel, setSel]   = useState(0);
  const [tab, setTab]   = useState("EQ");
  const [mFdr, setMFdr] = useState(0.75);
  const [mMtr, setMMtr] = useState([0, 0]);
  const mFdrRef = useRef(mFdr);
  useEffect(() => { mFdrRef.current = mFdr; }, [mFdr]);

  // Animate meters
  useEffect(() => {
    let raf;
    const tick = () => {
      setChs(prev => prev.map(ch => {
        if (ch.mute || ch.fader === 0) return { ...ch, meter: [ch.meter[0]*.87, ch.meter[1]*.87] };
        const b = ch.fader * (.55 + Math.random()*.38);
        return { ...ch, meter: [
          clamp(ch.meter[0]*.72 + (b+(Math.random()-.5)*.04)*.28, 0, 1),
          clamp(ch.meter[1]*.72 + (b+(Math.random()-.5)*.04)*.28, 0, 1),
        ]};
      }));
      setMMtr(p => {
        const b = mFdrRef.current * (.65 + Math.random()*.3);
        return [
          clamp(p[0]*.72 + (b+(Math.random()-.5)*.04)*.28, 0, 1),
          clamp(p[1]*.72 + (b+(Math.random()-.5)*.04)*.28, 0, 1),
        ];
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function upd(i, p)       { setChs(prev => prev.map((c,j) => j===i ? {...c,...p} : c)); }
  function updEQ(ci,bi,p)  { setChs(prev => prev.map((c,i) => i!==ci ? c : {...c, eq: c.eq.map((b,j) => j!==bi ? b : {...b,...p})})); }
  function updDyn(ci,k,p)  { setChs(prev => prev.map((c,i) => i!==ci ? c : {...c, [k]: {...c[k],...p}})); }

  const ch = chs[sel];
  const TABS = ["PRÉAMP", "EQ", "DYNAMIQUES", "ROUTAGE"];
  const tabBtn = active => ({
    background: active ? "#00adef" : "#1c1c1c", color: active ? "#000" : "#666",
    border:"none", borderRadius:3, padding:"3px 9px", fontSize:9, cursor:"pointer",
    fontWeight: active ? "bold" : "normal", letterSpacing:.5
  });

  return (
    <div style={{
      background:"#171717", color:"#ddd", height:"100vh", display:"flex", flexDirection:"column",
      fontFamily:"'Segoe UI',system-ui,sans-serif", fontSize:12, overflow:"hidden", userSelect:"none"
    }}>
      {/* ── HEADER ─────────────────────────────────────────────────── */}
      <div style={{ background:"#0e0e0e", borderBottom:"2px solid #00adef", padding:"5px 14px",
        display:"flex", alignItems:"center", gap:14, flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
          <span style={{ fontWeight:900, fontSize:20, color:"#00adef", letterSpacing:4 }}>SQ-6</span>
          <span style={{ fontSize:9, color:"#2a2a2a", letterSpacing:2 }}>ALLEN &amp; HEATH</span>
        </div>
        <div style={{ width:1, height:22, background:"#202020" }}/>
        <span style={{ fontSize:10, color:"#3a3a3a" }}>Simulateur de formation</span>
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background:ch.color }}/>
          <span style={{ fontSize:10, color:"#555" }}>Sélectionné : <b style={{ color:ch.color }}>{ch.name}</b></span>
        </div>
      </div>

      {/* ── MIDDLE (detail + master) ─────────────────────────────── */}
      <div style={{ flex:1, display:"flex", overflow:"hidden", minHeight:0 }}>

        {/* Detail Panel */}
        <div style={{ flex:1, padding:"10px 12px", display:"flex", flexDirection:"column", gap:8,
          overflowY:"auto", borderRight:"1px solid #1e1e1e" }}>

          {/* Channel ID bar + tab buttons */}
          <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
            <div style={{ width:12, height:12, borderRadius:"50%", background:ch.color }}/>
            <span style={{ fontWeight:"bold", fontSize:13 }}>CH {sel+1} — {ch.name}</span>
            <div style={{ marginLeft:"auto", display:"flex", gap:4 }}>
              {TABS.map(t => <button key={t} style={tabBtn(tab===t)} onClick={() => setTab(t)}>{t}</button>)}
            </div>
          </div>

          {/* Tab content */}
          {tab==="PRÉAMP"     && <PreampTab  ch={ch} upd={p => upd(sel, p)}/>}
          {tab==="EQ"         && <EQTab      ch={ch} idx={sel} updEQ={updEQ}/>}
          {tab==="DYNAMIQUES" && <DynTab     ch={ch} idx={sel} updDyn={updDyn}/>}
          {tab==="ROUTAGE"    && <RoutingTab ch={ch} upd={p => upd(sel, p)}/>}
        </div>

        {/* Master Section */}
        <div style={{ width:86, background:"#131313", padding:"10px 6px", display:"flex",
          flexDirection:"column", alignItems:"center", gap:6, flexShrink:0 }}>
          <span style={{ fontSize:8, color:"#3a3a3a", letterSpacing:1.5 }}>MASTER</span>
          <div style={{ display:"flex", gap:4 }}>
            <VMeter level={mMtr[0]} width={8} height={118}/>
            <VMeter level={mMtr[1]} width={8} height={118}/>
          </div>
          <VFader val={mFdr} set={setMFdr} h={108}/>
          <span style={{ fontSize:9, color:"#3a3a3a", letterSpacing:.5 }}>L / R</span>
        </div>
      </div>

      {/* ── CHANNEL STRIP BANK ──────────────────────────────────────── */}
      <div style={{ borderTop:"2px solid #1a1a1a", background:"#141414",
        padding:"5px 6px 4px", overflowX:"auto", flexShrink:0 }}>
        <div style={{ display:"flex", gap:4, minWidth:"max-content" }}>
          {chs.map((c, i) => (
            <Strip key={i} ch={c} sel={sel===i} onSel={() => setSel(i)} upd={p => upd(i, p)}/>
          ))}
          {/* Master strip */}
          <div style={{ minWidth:54, background:"#181818", borderRadius:4, padding:"3px 3px 4px",
            display:"flex", flexDirection:"column", alignItems:"center", gap:2,
            borderLeft:"2px solid #00adef", marginLeft:4 }}>
            <div style={{ width:"100%", height:3, background:"#00adef", borderRadius:"2px 2px 0 0" }}/>
            <span style={{ fontSize:8, color:"#00adef", fontWeight:"bold" }}>LR</span>
            <div style={{ display:"flex", gap:2 }}>
              <VMeter level={mMtr[0]} width={6} height={70}/>
              <VMeter level={mMtr[1]} width={6} height={70}/>
            </div>
            <VFader val={mFdr} set={setMFdr} h={85}/>
          </div>
        </div>
      </div>
    </div>
  );
}
