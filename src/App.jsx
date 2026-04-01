import { useState, useEffect, useRef } from "react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar } from "recharts";

const PATIENTS = [
  {
    id: 1,
    name: "Patient A-0217",
    age: 52,
    dx: "HR+/HER2− MBC",
    stage: "IV",
    molecular: "PIK3CA H1047R, TP53 WT",
    regimen: "Ribociclib + Letrozole",
    cycle: "C6D14",
    ecog: 1,
    lastImaging: "PR (−38% per RECIST 1.1)",
    ctdna: "0.12% VAF → 0.03% VAF (trending ↓)",
    wearable: "Apple Watch Series 9",
    alerts: [
      { type: "warning", title: "HRV Decline Detected", msg: "24h HRV dropped 31% from baseline — correlates with neutropenia onset in CDK4/6i cohort (PPV 0.74)", time: "2h ago", action: "Recommend CBC within 48h" },
      { type: "info", title: "Sleep Architecture Shift", msg: "Deep sleep decreased from 1.8h to 0.9h avg over 5 nights. Pattern consistent with fatigue progression.", time: "12h ago", action: "Consider PRO assessment at next visit" },
    ],
    riskScores: { neutropenia: 0.72, fatigue: 0.61, qtc: 0.18, hospitalization: 0.09 },
    responseProb: 0.81,
    vitals: {
      hr: generateTimeSeries(72, 5, 96, "hr"),
      hrv: generateTimeSeries(42, 8, 96, "hrv_decline"),
      sleep: generateSleepData(),
      activity: generateActivityData(),
      temp: generateTimeSeries(36.4, 0.3, 96, "temp"),
      spo2: generateTimeSeries(97.2, 0.8, 96, "spo2"),
    },
  },
  {
    id: 2,
    name: "Patient B-0891",
    age: 45,
    dx: "TNBC",
    stage: "IIIA",
    molecular: "BRCA1 pathogenic, PD-L1 CPS 15",
    regimen: "Pembrolizumab + Carboplatin/Paclitaxel",
    cycle: "C3D7",
    ecog: 0,
    lastImaging: "SD (−12% per RECIST 1.1)",
    ctdna: "0.45% VAF → 0.28% VAF (trending ↓)",
    wearable: "Oura Ring Gen 3",
    alerts: [
      { type: "critical", title: "Circadian Disruption Pattern", msg: "Rest-activity rhythm amplitude decreased 45% — early signal of immune-related fatigue vs. irAE in IO cohorts (sensitivity 0.68)", time: "4h ago", action: "Screen for thyroid/adrenal irAE + check TSH, cortisol" },
      { type: "success", title: "Activity Recovery On Track", msg: "Post-infusion step count recovery to baseline by D5 — consistent with good tolerance pattern.", time: "1d ago", action: "No action needed" },
    ],
    riskScores: { neutropenia: 0.45, fatigue: 0.38, irae: 0.52, hospitalization: 0.15 },
    responseProb: 0.64,
    vitals: {
      hr: generateTimeSeries(68, 6, 96, "hr"),
      hrv: generateTimeSeries(51, 10, 96, "stable"),
      sleep: generateSleepData(),
      activity: generateActivityData(),
      temp: generateTimeSeries(36.6, 0.4, 96, "temp_spike"),
      spo2: generateTimeSeries(97.8, 0.6, 96, "spo2"),
    },
  },
];

function generateTimeSeries(base, variance, points, pattern) {
  const data = [];
  for (let i = 0; i < points; i++) {
    const hour = i;
    const dayLabel = `D${Math.floor(i / 24) + 1}`;
    const hourLabel = `${String(i % 24).padStart(2, "0")}:00`;
    let value = base + (Math.random() - 0.5) * variance;
    if (pattern === "hrv_decline" && i > 60) value -= (i - 60) * 0.15;
    if (pattern === "temp_spike" && i > 48 && i < 60) value += 0.6;
    data.push({ hour, label: `${dayLabel} ${hourLabel}`, value: Math.round(value * 10) / 10 });
  }
  return data;
}

function generateSleepData() {
  return Array.from({ length: 14 }, (_, i) => ({
    day: `D${i + 1}`,
    deep: Math.max(0.4, 1.8 - i * 0.07 + (Math.random() - 0.5) * 0.4),
    light: 3.2 + (Math.random() - 0.5) * 0.6,
    rem: Math.max(0.5, 1.5 - i * 0.03 + (Math.random() - 0.5) * 0.3),
    awake: 0.5 + Math.random() * 0.4,
  }));
}

function generateActivityData() {
  return Array.from({ length: 14 }, (_, i) => {
    const isInfusionDay = i % 7 === 0;
    const base = isInfusionDay ? 2200 : 6500;
    return {
      day: `D${i + 1}`,
      steps: Math.round(base + (Math.random() - 0.5) * 2000),
      active: Math.round((isInfusionDay ? 12 : 35) + (Math.random() - 0.5) * 10),
    };
  });
}

const ALERT_STYLES = {
  critical: { bg: "#2d1215", border: "#dc2626", dot: "#ef4444", text: "#fca5a5" },
  warning: { bg: "#2d2412", border: "#d97706", dot: "#f59e0b", text: "#fcd34d" },
  info: { bg: "#0f1d2d", border: "#2563eb", dot: "#3b82f6", text: "#93c5fd" },
  success: { bg: "#0f2d1a", border: "#16a34a", dot: "#22c55e", text: "#86efac" },
};

function RiskGauge({ label, value, color }) {
  const pct = Math.round(value * 100);
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width="76" height="76" viewBox="0 0 76 76">
        <circle cx="38" cy="38" r={radius} fill="none" stroke="#1e293b" strokeWidth="6" />
        <circle cx="38" cy="38" r={radius} fill="none" stroke={color} strokeWidth="6" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 38 38)" style={{ transition: "stroke-dashoffset 1s ease" }} />
        <text x="38" y="42" textAnchor="middle" fill="#f1f5f9" fontSize="16" fontWeight="700" fontFamily="'JetBrains Mono', monospace">{pct}%</text>
      </svg>
      <span style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>{label}</span>
    </div>
  );
}

function MiniChart({ data, dataKey, color, height = 60, domain }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
        <defs>
          <linearGradient id={`grad-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.5} fill={`url(#grad-${color.replace("#", "")})`} dot={false} />
        {domain && <YAxis domain={domain} hide />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default function OncoSync() {
  const [activePatient, setActivePatient] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [mounted, setMounted] = useState(false);
  const [aiInsight, setAiInsight] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const patient = PATIENTS[activePatient];

  const fetchAIInsight = async () => {
    setLoadingAI(true);
    setAiInsight("");
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are OncoSync AI, an oncology clinical decision support assistant. Given this patient data, provide a brief (4-5 sentence) clinical synthesis and ONE specific, actionable recommendation for the treating oncologist. Be precise and evidence-aware. Do not use bullet points.

Patient: ${patient.age}yo, ${patient.dx}, ${patient.stage}
Molecular: ${patient.molecular}
Regimen: ${patient.regimen}, currently ${patient.cycle}
Last imaging: ${patient.lastImaging}
ctDNA trend: ${patient.ctdna}
ECOG: ${patient.ecog}

Wearable alerts:
${patient.alerts.map(a => `[${a.type.toUpperCase()}] ${a.title}: ${a.msg}`).join("\n")}

AI-predicted risks: Neutropenia ${Math.round(patient.riskScores.neutropenia * 100)}%, Fatigue ${Math.round(patient.riskScores.fatigue * 100)}%, ${patient.riskScores.irae != null ? `irAE ${Math.round(patient.riskScores.irae * 100)}%` : `QTc ${Math.round(patient.riskScores.qtc * 100)}%`}, Hospitalization ${Math.round(patient.riskScores.hospitalization * 100)}%
Predicted response probability: ${Math.round(patient.responseProb * 100)}%`
          }],
        }),
      });
      const data = await response.json();
      const text = data.content?.map(c => c.text || "").join("") || "Unable to generate insight.";
      setAiInsight(text);
    } catch (e) {
      setAiInsight("AI insight unavailable — ensure API connectivity.");
    }
    setLoadingAI(false);
  };

  const tabs = ["overview", "vitals", "sleep", "activity", "ai insight"];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0e17",
      color: "#e2e8f0",
      fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
      opacity: mounted ? 1 : 0,
      transition: "opacity 0.6s ease",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,500;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;600;700&family=Instrument+Serif&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        @keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* Header */}
      <div style={{
        padding: "20px 28px",
        borderBottom: "1px solid #1e293b",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "linear-gradient(180deg, #0f1520 0%, #0a0e17 100%)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: "linear-gradient(135deg, #06b6d4, #8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700, color: "#fff",
          }}>⟡</div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.5, fontFamily: "'Instrument Serif', serif", color: "#f8fafc" }}>
              OncoSync
            </div>
            <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 500 }}>
              Wearable-Integrated Precision Oncology
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", animation: "pulse-dot 2s infinite" }} />
          <span style={{ fontSize: 12, color: "#64748b" }}>Live Stream</span>
        </div>
      </div>

      {/* Patient Selector */}
      <div style={{ padding: "16px 28px", display: "flex", gap: 10, borderBottom: "1px solid #1e293b" }}>
        {PATIENTS.map((p, i) => (
          <button key={p.id} onClick={() => { setActivePatient(i); setAiInsight(""); }} style={{
            padding: "10px 18px", borderRadius: 10, border: "1px solid",
            borderColor: activePatient === i ? "#8b5cf6" : "#1e293b",
            background: activePatient === i ? "rgba(139,92,246,0.1)" : "transparent",
            color: activePatient === i ? "#c4b5fd" : "#94a3b8",
            cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s",
            fontFamily: "inherit",
          }}>
            <div>{p.name}</div>
            <div style={{ fontSize: 11, fontWeight: 400, marginTop: 2, opacity: 0.7 }}>{p.dx} · {p.regimen.split(" + ")[0]}</div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ padding: "0 28px", display: "flex", gap: 0, borderBottom: "1px solid #1e293b" }}>
        {tabs.map(t => (
          <button key={t} onClick={() => { setActiveTab(t); if (t === "ai insight" && !aiInsight) fetchAIInsight(); }} style={{
            padding: "12px 20px", border: "none", background: "none",
            color: activeTab === t ? "#f1f5f9" : "#64748b",
            fontSize: 13, fontWeight: 600, cursor: "pointer",
            borderBottom: activeTab === t ? "2px solid #8b5cf6" : "2px solid transparent",
            textTransform: "capitalize", fontFamily: "inherit", transition: "all 0.2s",
          }}>{t}</button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "20px 28px", animation: "fadeUp 0.4s ease" }} key={`${activePatient}-${activeTab}`}>

        {activeTab === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Patient Card */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 12, fontWeight: 600 }}>Clinical Context</div>
                {[
                  ["Diagnosis", `${patient.dx}, Stage ${patient.stage}`],
                  ["Molecular", patient.molecular],
                  ["Regimen", patient.regimen],
                  ["Cycle", patient.cycle],
                  ["ECOG", patient.ecog],
                  ["Imaging", patient.lastImaging],
                  ["ctDNA", patient.ctdna],
                  ["Wearable", patient.wearable],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #1e293b" }}>
                    <span style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>{k}</span>
                    <span style={{ fontSize: 12, color: "#cbd5e1", fontWeight: 500, textAlign: "right", maxWidth: "65%", fontFamily: "'JetBrains Mono', monospace" }}>{v}</span>
                  </div>
                ))}
              </div>

              {/* Risk Scores */}
              <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 16, fontWeight: 600 }}>
                  AI-Predicted 7-Day Risk
                </div>
                <div style={{ display: "flex", justifyContent: "space-around", flexWrap: "wrap", gap: 12 }}>
                  <RiskGauge label="Neutropenia" value={patient.riskScores.neutropenia} color={patient.riskScores.neutropenia > 0.6 ? "#ef4444" : "#f59e0b"} />
                  <RiskGauge label="Fatigue" value={patient.riskScores.fatigue} color={patient.riskScores.fatigue > 0.5 ? "#f59e0b" : "#22c55e"} />
                  {patient.riskScores.irae != null ? (
                    <RiskGauge label="irAE" value={patient.riskScores.irae} color={patient.riskScores.irae > 0.4 ? "#f59e0b" : "#22c55e"} />
                  ) : (
                    <RiskGauge label="QTc" value={patient.riskScores.qtc} color="#22c55e" />
                  )}
                  <RiskGauge label="ED Visit" value={patient.riskScores.hospitalization} color="#22c55e" />
                </div>
                <div style={{ marginTop: 20, padding: "12px 16px", borderRadius: 10, background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)" }}>
                  <div style={{ fontSize: 11, color: "#8b5cf6", textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, marginBottom: 4 }}>Response Probability</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                    <span style={{ fontSize: 28, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: "#c4b5fd" }}>{Math.round(patient.responseProb * 100)}%</span>
                    <span style={{ fontSize: 12, color: "#94a3b8" }}>predicted ORR at 12 wk</span>
                  </div>
                  <div style={{ marginTop: 8, height: 6, borderRadius: 3, background: "#1e293b", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${patient.responseProb * 100}%`, borderRadius: 3, background: "linear-gradient(90deg, #8b5cf6, #06b6d4)", transition: "width 1s ease" }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Alerts */}
            <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 14, fontWeight: 600 }}>Active Alerts</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {patient.alerts.map((alert, i) => {
                  const s = ALERT_STYLES[alert.type];
                  return (
                    <div key={i} style={{ background: s.bg, border: `1px solid ${s.border}33`, borderRadius: 10, padding: "14px 16px", borderLeft: `3px solid ${s.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 7, height: 7, borderRadius: "50%", background: s.dot, animation: alert.type === "critical" ? "pulse-dot 1s infinite" : "none" }} />
                          <span style={{ fontSize: 13, fontWeight: 700, color: s.text }}>{alert.title}</span>
                        </div>
                        <span style={{ fontSize: 11, color: "#64748b" }}>{alert.time}</span>
                      </div>
                      <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.5, marginBottom: 8 }}>{alert.msg}</div>
                      <div style={{ fontSize: 12, color: s.text, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>→ {alert.action}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mini Vitals Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              {[
                { label: "Heart Rate", data: patient.vitals.hr, key: "value", color: "#ef4444", unit: "bpm", last: patient.vitals.hr[patient.vitals.hr.length - 1].value },
                { label: "HRV", data: patient.vitals.hrv, key: "value", color: "#8b5cf6", unit: "ms", last: patient.vitals.hrv[patient.vitals.hrv.length - 1].value },
                { label: "Temperature", data: patient.vitals.temp, key: "value", color: "#f59e0b", unit: "°C", last: patient.vitals.temp[patient.vitals.temp.length - 1].value },
                { label: "SpO₂", data: patient.vitals.spo2, key: "value", color: "#06b6d4", unit: "%", last: patient.vitals.spo2[patient.vitals.spo2.length - 1].value },
              ].map(v => (
                <div key={v.label} style={{ background: "#111827", borderRadius: 12, padding: "14px 16px", border: "1px solid #1e293b" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>{v.label}</span>
                    <span style={{ fontSize: 16, fontWeight: 700, color: v.color, fontFamily: "'JetBrains Mono', monospace" }}>{v.last}<span style={{ fontSize: 10, color: "#64748b", marginLeft: 2 }}>{v.unit}</span></span>
                  </div>
                  <MiniChart data={v.data.slice(-48)} dataKey="value" color={v.color} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "vitals" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {[
              { title: "Heart Rate (96h)", data: patient.vitals.hr, color: "#ef4444", unit: "bpm" },
              { title: "Heart Rate Variability (96h)", data: patient.vitals.hrv, color: "#8b5cf6", unit: "ms" },
              { title: "Skin Temperature (96h)", data: patient.vitals.temp, color: "#f59e0b", unit: "°C" },
              { title: "SpO₂ (96h)", data: patient.vitals.spo2, color: "#06b6d4", unit: "%" },
            ].map(chart => (
              <div key={chart.title} style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 12 }}>{chart.title}</div>
                <ResponsiveContainer width="100%" height={140}>
                  <AreaChart data={chart.data} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                    <defs>
                      <linearGradient id={`g-${chart.color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chart.color} stopOpacity={0.25} />
                        <stop offset="100%" stopColor={chart.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#475569" }} interval={23} />
                    <YAxis tick={{ fontSize: 10, fill: "#475569" }} width={36} />
                    <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12, color: "#e2e8f0" }} />
                    <Area type="monotone" dataKey="value" stroke={chart.color} strokeWidth={2} fill={`url(#g-${chart.color.slice(1)})`} dot={false} name={chart.unit} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        )}

        {activeTab === "sleep" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 12 }}>Sleep Architecture (14-Day Trend)</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={patient.vitals.sleep} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={30} label={{ value: "hours", angle: -90, position: "insideLeft", style: { fontSize: 10, fill: "#475569" } }} />
                  <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12, color: "#e2e8f0" }} />
                  <Bar dataKey="deep" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} name="Deep" />
                  <Bar dataKey="light" stackId="a" fill="#818cf8" name="Light" />
                  <Bar dataKey="rem" stackId="a" fill="#a78bfa" name="REM" />
                  <Bar dataKey="awake" stackId="a" fill="#334155" radius={[3, 3, 0, 0]} name="Awake" />
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", gap: 20, justifyContent: "center", marginTop: 12 }}>
                {[["Deep", "#6366f1"], ["Light", "#818cf8"], ["REM", "#a78bfa"], ["Awake", "#334155"]].map(([l, c]) => (
                  <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
                    <span style={{ fontSize: 11, color: "#94a3b8" }}>{l}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 8 }}>Clinical Relevance</div>
              <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.7 }}>
                Deep sleep has declined from ~1.8h to ~0.9h over the monitoring period. In CDK4/6i-treated patients, progressive deep sleep reduction has been associated with grade ≥2 fatigue onset (r = −0.62, internal cohort data). The AI engine factors sleep architecture changes into both fatigue risk scoring and treatment tolerance modeling.
              </div>
            </div>
          </div>
        )}

        {activeTab === "activity" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 12 }}>Daily Steps (14-Day)</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={patient.vitals.activity} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={40} />
                  <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12, color: "#e2e8f0" }} />
                  <Bar dataKey="steps" fill="#06b6d4" radius={[4, 4, 0, 0]} name="Steps" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 12 }}>Active Minutes</div>
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={patient.vitals.activity} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                  <defs>
                    <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={30} />
                  <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12, color: "#e2e8f0" }} />
                  <Area type="monotone" dataKey="active" stroke="#22c55e" strokeWidth={2} fill="url(#actGrad)" name="Active min" />
                </AreaChart>
              </ResponsiveContainer>
              <div style={{ marginTop: 12, fontSize: 13, color: "#94a3b8", lineHeight: 1.7 }}>
                Note the cyclical pattern: step counts dip sharply on infusion days (D1, D8) and recover by D5 post-infusion. The AI engine models each patient's individual recovery trajectory — slower-than-expected recovery is an early signal for dose modification consideration.
              </div>
            </div>
          </div>
        )}

        {activeTab === "ai insight" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{
              background: "linear-gradient(135deg, rgba(139,92,246,0.08), rgba(6,182,212,0.08))",
              borderRadius: 14, padding: 24, border: "1px solid rgba(139,92,246,0.2)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #8b5cf6, #06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⟡</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0" }}>OncoSync AI Clinical Synthesis</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Powered by Claude · Context-aware multimodal analysis</div>
                </div>
              </div>
              {loadingAI ? (
                <div style={{
                  height: 80, borderRadius: 8, background: "linear-gradient(90deg, #1e293b 25%, #334155 50%, #1e293b 75%)",
                  backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite",
                }} />
              ) : aiInsight ? (
                <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.8, fontFamily: "'DM Sans', sans-serif" }}>{aiInsight}</div>
              ) : (
                <div style={{ textAlign: "center", padding: 20 }}>
                  <button onClick={fetchAIInsight} style={{
                    padding: "12px 28px", borderRadius: 10, border: "1px solid #8b5cf6",
                    background: "rgba(139,92,246,0.15)", color: "#c4b5fd", fontSize: 14, fontWeight: 600,
                    cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s",
                  }}>Generate AI Clinical Synthesis</button>
                </div>
              )}
            </div>
            {aiInsight && (
              <button onClick={fetchAIInsight} style={{
                padding: "10px 20px", borderRadius: 8, border: "1px solid #334155",
                background: "#111827", color: "#94a3b8", fontSize: 12, fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit", alignSelf: "flex-start",
              }}>↻ Regenerate</button>
            )}
            <div style={{ background: "#111827", borderRadius: 14, padding: 20, border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10, fontWeight: 600 }}>How It Works</div>
              <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.8 }}>
                OncoSync's AI engine ingests continuous wearable physiological streams alongside structured clinical data — treatment regimen, molecular profile, imaging response, and ctDNA kinetics. It generates regimen-specific risk predictions using temporal fusion transformers trained on longitudinal oncology-wearable datasets, then synthesizes findings into actionable clinical recommendations for the treating physician. The system is designed as a decision-support tool, not a replacement for clinical judgment.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ padding: "16px 28px", borderTop: "1px solid #1e293b", textAlign: "center" }}>
        <span style={{ fontSize: 11, color: "#475569" }}>OncoSync v0.1 · Hackathon Prototype · Not for clinical use · Simulated data</span>
      </div>
    </div>
  );
}

