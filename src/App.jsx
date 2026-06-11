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
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      padding: "40px 20px",
    }}>
      <div style={{ textAlign: "center", marginBottom: 48 }}>
        <div style={{
          fontSize: 13,
          letterSpacing: 4,
          color: ACC,
          textTransform: "uppercase",
          marginBottom: 12,
          fontWeight: 600,
        }}>
          Allen &amp; Heath
        </div>
        <h1 style={{
          margin: 0,
          fontSize: 36,
          fontWeight: 700,
          color: "#e8eaec",
          letterSpacing: -1,
        }}>
          SQ-6 Simulateur
        </h1>
        <p style={{
          marginTop: 12,
          color: "#6b7280",
          fontSize: 15,
          maxWidth: 480,
        }}>
          Outil de formation interactif pour la console de mixage numérique SQ-6.
          Choisissez un mode ci-dessous.
        </p>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 16,
        maxWidth: 680,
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
              padding: "24px 20px",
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
            <div style={{ fontSize: 28, marginBottom: 10 }}>{m.icon}</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#e8eaec", marginBottom: 6 }}>
              {m.label}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>
              {m.sub}
            </div>
          </button>
        ))}
      </div>

      <p style={{ marginTop: 40, fontSize: 11, color: "#374151" }}>
        Référence : SQ Reference Guide V1.5.0 Fr
      </p>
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
