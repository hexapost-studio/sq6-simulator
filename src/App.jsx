import { useState, useEffect } from "react";
import SQ6Formation from "./components/SQ6Formation";
import SQ6Emulator from "./components/SQ6Emulator";
import SQ6Sim from "./components/SQ6Sim";
import Markdown from "react-markdown";
import coursRaw from "./content/cours_console_universelle.md?raw";

const ACC = "#19c2c9";
const DARK = "#0e1012";

const MODES = [
  {
    id: "formation",
    label: "Mode Formation",
    sub: "48 canaux · 8 modules guidés · validation automatique",
    icon: "🎓",
  },
  {
    id: "emulator",
    label: "Émulateur Fidèle",
    sub: "Surface réelle SQ-6 · 24+1 faders · 6 layers · Mix Select",
    icon: "🎚️",
  },
  {
    id: "sim",
    label: "Simulateur Rapide",
    sub: "16 canaux · exploration libre · interface compacte",
    icon: "⚡",
  },
  {
    id: "cours",
    label: "Cours Théorique",
    sub: "Signal flow universel · lexique multi-marques",
    icon: "📖",
  },
];

export default function App() {
  const [mode, setMode] = useState(null);

  useEffect(() => {
    document.title = mode
      ? `SQ-6 – ${MODES.find((m) => m.id === mode)?.label}`
      : "Allen & Heath SQ-6 – Simulateur de Formation";
  }, [mode]);

  if (mode === "formation") return <WithBack onBack={() => setMode(null)}><SQ6Formation /></WithBack>;
  if (mode === "emulator") return <WithBack onBack={() => setMode(null)}><SQ6Emulator /></WithBack>;
  if (mode === "sim") return <WithBack onBack={() => setMode(null)}><SQ6Sim /></WithBack>;
  if (mode === "cours") return <WithBack onBack={() => setMode(null)}><CoursPage /></WithBack>;

  return (
    <div style={{
      minHeight: "100vh",
      background: DARK,
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>
      {/* Hero — photo réelle de la console */}
      <div style={{
        position: "relative",
        height: 340,
        overflow: "hidden",
        borderBottom: `1px solid #1e2226`,
      }}>
        <img
          src="/images/sq6-angle-gauche.jpg"
          alt="Allen & Heath SQ-6"
          style={{
            position: "absolute", inset: 0, width: "100%", height: "100%",
            objectFit: "cover", objectPosition: "center 30%",
            filter: "brightness(0.45)",
          }}
        />
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, transparent 40%, #0e1012 100%)",
        }} />
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          padding: "0 48px 36px",
        }}>
          <div style={{ fontSize: 11, letterSpacing: 5, color: ACC, textTransform: "uppercase", marginBottom: 8, fontWeight: 600 }}>
            Allen &amp; Heath
          </div>
          <h1 style={{ margin: 0, fontSize: 42, fontWeight: 800, color: "#f1f3f5", letterSpacing: -1.5, lineHeight: 1 }}>
            SQ-6 Simulateur
          </h1>
          <p style={{ marginTop: 10, color: "#9ca3af", fontSize: 14, maxWidth: 520, lineHeight: 1.5 }}>
            Apprendre la SQ-6 en profondeur — puis transposer ces connaissances
            sur n'importe quelle table numérique.
          </p>
        </div>
      </div>

      {/* Cards de navigation */}
      <div style={{ padding: "40px 48px 60px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 14,
          maxWidth: 860,
          width: "100%",
        }}>
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              style={{
                background: "#141517",
                border: `1px solid #2a2d31`,
                borderRadius: 10,
                padding: "22px 18px",
                cursor: "pointer",
                textAlign: "left",
                transition: "border-color 0.15s, background 0.15s",
                outline: "none",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = ACC;
                e.currentTarget.style.background = "#1a1d20";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#2a2d31";
                e.currentTarget.style.background = "#141517";
              }}
            >
              <div style={{ fontSize: 26, marginBottom: 10 }}>{m.icon}</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaec", marginBottom: 5 }}>
                {m.label}
              </div>
              <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>
                {m.sub}
              </div>
            </button>
          ))}
        </div>

        {/* Plan de surface */}
        <div style={{ maxWidth: 860, width: "100%", marginTop: 40 }}>
          <div style={{ fontSize: 11, letterSpacing: 2, color: "#4b5563", textTransform: "uppercase", marginBottom: 14, fontWeight: 600 }}>
            Plan de surface — SQ-6
          </div>
          <img
            src="/images/sq6-plan-surface.png"
            alt="Plan technique surface Allen & Heath SQ-6"
            style={{
              width: "100%", borderRadius: 8,
              border: "1px solid #1e2226",
              filter: "brightness(0.9) contrast(1.05)",
            }}
          />
          <div style={{ display: "flex", gap: 40, marginTop: 20 }}>
            <img
              src="/images/sq6-angle-droit.jpg"
              alt="SQ-6 côté Mix Select"
              style={{ width: "48%", borderRadius: 8, border: "1px solid #1e2226" }}
            />
            <img
              src="/images/sq6-touchscreen-fx.jpg"
              alt="Écran tactile SQ-6 — onglet FX"
              style={{ width: "48%", borderRadius: 8, border: "1px solid #1e2226" }}
            />
          </div>
        </div>

        <p style={{ marginTop: 32, fontSize: 11, color: "#374151" }}>
          Référence : SQ Reference Guide V1.5.0 Fr · Allen &amp; Heath
        </p>
      </div>
    </div>
  );
}

function WithBack({ onBack, children }) {
  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={onBack}
        style={{
          position: "fixed",
          top: 10,
          left: 10,
          zIndex: 9999,
          background: "#141517",
          border: `1px solid ${ACC}`,
          color: ACC,
          borderRadius: 6,
          padding: "5px 12px",
          fontSize: 11,
          cursor: "pointer",
          letterSpacing: 1,
          fontWeight: 600,
          opacity: 0.85,
        }}
      >
        ← Accueil
      </button>
      {children}
    </div>
  );
}

function CoursPage() {
  return (
    <div style={{
      maxWidth: 760,
      margin: "60px auto",
      padding: "0 24px 80px",
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      color: "#d1d5db",
      lineHeight: 1.7,
    }}>
      <style>{`
        .md-cours h1 { color: #e8eaec; border-bottom: 1px solid #2a2d31; padding-bottom: 8px; }
        .md-cours h2 { color: ${ACC}; margin-top: 36px; }
        .md-cours h3 { color: #9ca3af; }
        .md-cours code { background: #1e2124; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; color: ${ACC}; }
        .md-cours pre { background: #1e2124; padding: 16px; border-radius: 8px; overflow-x: auto; }
        .md-cours pre code { background: none; padding: 0; }
        .md-cours table { border-collapse: collapse; width: 100%; margin: 16px 0; }
        .md-cours th { background: #1e2124; color: ${ACC}; padding: 8px 12px; text-align: left; border: 1px solid #2a2d31; }
        .md-cours td { padding: 7px 12px; border: 1px solid #2a2d31; }
        .md-cours blockquote { border-left: 3px solid ${ACC}; margin: 0; padding-left: 16px; color: #9ca3af; }
        .md-cours a { color: ${ACC}; }
        .md-cours hr { border-color: #2a2d31; }
      `}</style>
      <div className="md-cours">
        <Markdown>{coursRaw}</Markdown>
      </div>
    </div>
  );
}
