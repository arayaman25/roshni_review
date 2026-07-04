import { useState, useRef, useEffect } from "react";
import { generateTemplateReview } from "./templateReview.js";

// ─────────────────────────────────────────────────────────────
// ROSHNI ELECTRONICS · AI Review Assistant
// Free by default: reviews are generated locally from the
// customer's answers. If the deployment has an ANTHROPIC_API_KEY
// set, /api/generate upgrades generation to Claude automatically.
// ─────────────────────────────────────────────────────────────

const GOOGLE_REVIEW_URL = "https://maps.app.goo.gl/c4mjbAwAqEqDiCSi7";

const BLUE = "#2447C5";
const BLUE_SOFT = "#E7EBFB";
const INK = "#15171C";
const MUTED = "#5C6470";
const BORDER = "#DDE0E6";
const BG = "#F7F5EF";
const SANS = "'Inter','Segoe UI',system-ui,-apple-system,sans-serif";

const QUESTIONS = [
  { id: "product", type: "text", label: "What product or service did you purchase?", placeholder: "e.g. Samsung 43-inch Smart TV, phone repair…", required: true },
  { id: "rating", type: "stars", label: "How satisfied are you overall?", required: true },
  { id: "staff", type: "chips", label: "How was the staff's behavior?", options: ["Very friendly & helpful", "Polite and professional", "Just okay", "Could be better"] },
  { id: "quality", type: "chips", label: "How was the product quality?", options: ["Excellent", "Good", "Average", "Below expectations"] },
  { id: "price", type: "chips", label: "Were you satisfied with the price?", options: ["Great value", "Fair price", "Slightly expensive", "Overpriced"] },
  { id: "experience", type: "chips", label: "Was the shopping experience smooth?", options: ["Very smooth", "Mostly smooth", "A few hiccups", "Frustrating"] },
  { id: "liked", type: "text", label: "What did you like the most?", placeholder: "Anything that stood out (optional)", optional: true },
  { id: "improve", type: "text", label: "Is there anything we could improve?", placeholder: "Honest feedback helps us (optional)", optional: true },
  { id: "recommend", type: "chips", label: "Would you recommend us to others?", options: ["Definitely", "Probably", "Not sure", "No"] },
];

async function generateReview(answers, avoidText) {
  // Try the serverless function first. If AI isn't configured
  // (or anything fails), fall back to the free local generator.
  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, avoidText: avoidText || null }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.mode === "ai" && data.review) return data.review;
    }
  } catch {
    // offline / local dev without vercel — fine, use template
  }
  return generateTemplateReview(answers);
}

// ── Pieces ──────────────────────────────────────────────────

function Sparkle({ size = 16, color = BLUE }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2z" fill={color} />
      <path d="M19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9L19 15z" fill={color} opacity="0.85" />
    </svg>
  );
}

function Check({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke={BLUE} strokeWidth="1.8" />
      <path d="M8 12.2l2.6 2.6L16 9.5" stroke={BLUE} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Stars({ value, onChange, size = 42, readOnly = false }) {
  const [hover, setHover] = useState(0);
  const active = hover || value || 0;
  return (
    <div style={{ display: "flex", gap: 6 }} role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => !readOnly && onChange && onChange(n)}
          onMouseEnter={() => !readOnly && setHover(n)}
          onMouseLeave={() => !readOnly && setHover(0)}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          disabled={readOnly}
          style={{
            background: "none", border: "none",
            cursor: readOnly ? "default" : "pointer",
            padding: 2, fontSize: size, lineHeight: 1,
            color: n <= active ? "#F6B21B" : "#D9DCE2",
            transition: "color 120ms ease, transform 120ms ease",
            transform: !readOnly && hover === n ? "scale(1.12)" : "scale(1)",
          }}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function Radio({ selected }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 22, height: 22, borderRadius: "50%",
        border: `2px solid ${selected ? BLUE : "#8A93C9"}`,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0, transition: "all 130ms ease", background: "#fff",
      }}
    >
      {selected && <span style={{ width: 11, height: 11, borderRadius: "50%", background: BLUE }} />}
    </span>
  );
}

// ── Main app ────────────────────────────────────────────────

export default function App() {
  const [stage, setStage] = useState("welcome");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [review, setReview] = useState("");
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const textRef = useRef(null);

  const q = QUESTIONS[step];
  const pct = Math.round((step / QUESTIONS.length) * 100);

  useEffect(() => {
    if (editing && textRef.current) textRef.current.focus();
  }, [editing]);

  const setAnswer = (id, value) => setAnswers((a) => ({ ...a, [id]: value }));

  const canProceed = () => {
    if (!q) return false;
    const v = answers[q.id];
    if (q.optional) return true;
    if (q.type === "stars") return v >= 1;
    return v !== undefined && String(v).trim() !== "";
  };

  const next = () => {
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else runGenerate(false);
  };
  const back = () => (step > 0 ? setStep(step - 1) : setStage("welcome"));

  async function runGenerate(isRegen) {
    setStage("generating");
    setError("");
    setEditing(false);
    try {
      const text = await generateReview(answers, isRegen ? review : null);
      setReview(text);
      setStage("result");
    } catch (e) {
      setError("Could not generate the review right now. Please try again.");
      setStage(isRegen ? "result" : "questions");
    }
  }

  const copyReview = async () => {
    try {
      await navigator.clipboard.writeText(review);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = review;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const postOnGoogle = () => window.open(GOOGLE_REVIEW_URL, "_blank", "noopener");

  const restart = () => {
    setStage("welcome");
    setStep(0);
    setAnswers({});
    setReview("");
    setEditing(false);
    setError("");
  };

  const S = {
    page: {
      minHeight: "100vh", background: BG,
      display: "flex", flexDirection: "column", alignItems: "center",
      padding: "40px 16px 48px", fontFamily: SANS, color: INK,
    },
    badge: {
      display: "inline-flex", alignItems: "center", gap: 8,
      background: BLUE_SOFT, color: BLUE, borderRadius: 999,
      padding: "9px 20px", fontSize: 13.5, fontWeight: 700, letterSpacing: "0.12em",
    },
    title: {
      fontSize: "clamp(30px, 6vw, 44px)", fontWeight: 800,
      letterSpacing: "-0.02em", margin: "16px 0 28px", textAlign: "center",
    },
    card: {
      width: "100%", maxWidth: 640, background: "#FFFFFF",
      borderRadius: 24, boxShadow: "0 10px 40px rgba(21,23,28,0.08)", overflow: "hidden",
    },
    hero: {
      background: BLUE, color: "#fff", padding: "34px 32px",
      display: "flex", gap: 20, alignItems: "flex-start",
    },
    heroIcon: {
      width: 64, height: 64, borderRadius: "50%",
      background: "rgba(255,255,255,0.14)",
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
    },
    body: { padding: "28px 32px 32px" },
    primaryBtn: (disabled) => ({
      width: "100%", padding: "16px 24px", borderRadius: 14, border: "none",
      background: disabled ? "#9AA5D6" : BLUE, color: "#fff",
      fontWeight: 700, fontSize: 17, cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: SANS, display: "flex", alignItems: "center",
      justifyContent: "center", gap: 10, transition: "background 130ms ease",
    }),
    smallPrimary: (disabled) => ({
      padding: "13px 30px", borderRadius: 14, border: "none",
      background: disabled ? "#9AA5D6" : BLUE, color: "#fff",
      fontWeight: 700, fontSize: 16, cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: SANS, display: "inline-flex", alignItems: "center", gap: 8,
      transition: "background 130ms ease",
    }),
    backBtn: {
      background: "none", border: "none", color: INK, fontSize: 16,
      fontWeight: 600, cursor: "pointer", fontFamily: SANS,
      display: "inline-flex", alignItems: "center", gap: 8, padding: "13px 8px",
    },
    outlineBtn: {
      padding: "12px 18px", borderRadius: 12, border: `1.5px solid ${BORDER}`,
      background: "#fff", color: INK, fontWeight: 600, fontSize: 14.5,
      cursor: "pointer", fontFamily: SANS,
      transition: "border-color 130ms ease, background 130ms ease",
    },
    optionCard: (selected) => ({
      width: "100%", display: "flex", alignItems: "center", gap: 16,
      padding: "20px 22px", borderRadius: 16,
      border: `1.5px solid ${selected ? BLUE : BORDER}`,
      background: selected ? "#F3F5FD" : "#fff",
      color: INK, fontSize: 17, fontWeight: 600, cursor: "pointer",
      fontFamily: SANS, textAlign: "left", transition: "all 130ms ease",
      boxShadow: selected ? "0 0 0 3px rgba(36,71,197,0.1)" : "none",
    }),
    input: {
      width: "100%", boxSizing: "border-box", background: "#fff",
      border: `1.5px solid ${BORDER}`, borderRadius: 14, color: INK,
      fontSize: 16.5, padding: "16px 18px", outline: "none",
      fontFamily: SANS, lineHeight: 1.6,
    },
    progressTrack: { height: 6, borderRadius: 99, background: "#DFE2EA", overflow: "hidden", marginTop: 10 },
    progressFill: {
      height: "100%", width: `${pct}%`, background: BLUE,
      borderRadius: 99, transition: "width 300ms ease",
    },
    footer: { marginTop: 26, display: "flex", alignItems: "center", gap: 8, color: MUTED, fontSize: 14.5 },
    qLabel: {
      fontSize: "clamp(24px, 4.5vw, 30px)", fontWeight: 800,
      letterSpacing: "-0.015em", margin: "26px 0 24px", lineHeight: 1.25,
    },
  };

  return (
    <div style={S.page}>
      <style>{`
        textarea:focus, input:focus { border-color: ${BLUE} !important; box-shadow: 0 0 0 3px rgba(36,71,197,0.12); }
        button:not(:disabled):active { transform: translateY(1px); }
        @keyframes spin { to { transform: rotate(360deg) } }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
      `}</style>

      <div style={S.badge}><Sparkle /> AI REVIEW ASSISTANT</div>
      <h1 style={S.title}>ROSHNI ELECTRONICS</h1>

      {stage === "welcome" && (
        <div style={S.card}>
          <div style={S.hero}>
            <div style={S.heroIcon}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3C7 3 3 6.6 3 11c0 2.2 1 4.1 2.6 5.5L5 21l3.6-1.6c1 .4 2.2.6 3.4.6 5 0 9-3.6 9-8s-4-8-9-8z" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="M12 7.6l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3L12 7.6z" fill="#fff" />
              </svg>
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "clamp(22px, 4vw, 28px)", fontWeight: 800, letterSpacing: "-0.01em" }}>
                Thank you for shopping with us!
              </h2>
              <p style={{ margin: "10px 0 0", fontSize: 17, lineHeight: 1.55, color: "rgba(255,255,255,0.92)" }}>
                Answer a few quick questions and we'll help you draft an honest
                Google review — in your own words.
              </p>
            </div>
          </div>
          <div style={S.body}>
            <div style={{ display: "flex", flexDirection: "column", gap: 18, padding: "6px 0 26px" }}>
              {[
                "Takes less than 1 minute",
                "You stay in control — edit before posting",
                "Nothing is invented; only your answers are used",
              ].map((t) => (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 17 }}>
                  <Check /> {t}
                </div>
              ))}
            </div>
            <button style={S.primaryBtn(false)} onClick={() => setStage("questions")}>
              Start Now <span aria-hidden="true">→</span>
            </button>
            {error && <p style={{ color: "#C43D2F", fontSize: 14.5, marginTop: 14 }}>{error}</p>}
          </div>
        </div>
      )}

      {stage === "questions" && q && (
        <div style={S.card}>
          <div style={{ ...S.body, paddingTop: 32 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 600 }}>
              <span>Question {step + 1} of {QUESTIONS.length}{q.optional ? " · optional" : ""}</span>
              <span style={{ color: MUTED }}>{pct}%</span>
            </div>
            <div style={S.progressTrack}><div style={S.progressFill} /></div>

            <h2 style={S.qLabel}>{q.label}</h2>

            {q.type === "text" && (
              <textarea
                rows={3}
                style={{ ...S.input, resize: "vertical" }}
                placeholder={q.placeholder}
                value={answers[q.id] || ""}
                onChange={(e) => setAnswer(q.id, e.target.value)}
              />
            )}

            {q.type === "stars" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <Stars value={answers.rating || 0} onChange={(n) => setAnswer("rating", n)} />
                {answers.rating ? (
                  <span style={{ color: MUTED, fontSize: 15.5 }}>
                    {["", "Very dissatisfied", "Dissatisfied", "It was okay", "Satisfied", "Very satisfied"][answers.rating]}
                  </span>
                ) : null}
              </div>
            )}

            {q.type === "chips" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button key={opt} style={S.optionCard(selected)} onClick={() => setAnswer(q.id, selected ? undefined : opt)}>
                      <Radio selected={selected} /> {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {error && <p style={{ color: "#C43D2F", fontSize: 14.5, marginTop: 14 }}>{error}</p>}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 32 }}>
              <button style={S.backBtn} onClick={back}><span aria-hidden="true">←</span> Back</button>
              <button style={S.smallPrimary(!canProceed())} disabled={!canProceed()} onClick={next}>
                {step === QUESTIONS.length - 1
                  ? "Generate Review"
                  : q.optional && !String(answers[q.id] || "").trim()
                  ? "Skip"
                  : "Next"}{" "}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === "generating" && (
        <div style={S.card}>
          <div style={{ ...S.body, textAlign: "center", padding: "56px 32px" }}>
            <div style={{ display: "inline-flex", animation: "spin 1.6s linear infinite" }}>
              <Sparkle size={34} />
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "18px 0 8px" }}>Drafting your review…</h2>
            <p style={{ color: MUTED, fontSize: 15.5, margin: 0 }}>Using only what you told us — nothing more.</p>
          </div>
        </div>
      )}

      {stage === "result" && (
        <div style={S.card}>
          <div style={{ ...S.body, paddingTop: 30 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Stars value={answers.rating} readOnly size={26} />
                <span style={{ color: MUTED, fontSize: 15, fontWeight: 600 }}>{answers.rating}/5</span>
              </div>
              <span style={{ color: MUTED, fontSize: 13.5 }}>
                {review.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>

            <textarea
              ref={textRef}
              rows={7}
              readOnly={!editing}
              value={review}
              onChange={(e) => setReview(e.target.value)}
              style={{
                ...S.input, marginTop: 18,
                background: editing ? "#fff" : "#FAFAF8",
                border: editing ? `1.5px solid ${BLUE}` : S.input.border,
                boxShadow: editing ? "0 0 0 3px rgba(36,71,197,0.12)" : "none",
                cursor: editing ? "text" : "default",
                resize: "vertical",
              }}
            />

            {error && <p style={{ color: "#C43D2F", fontSize: 14.5, marginTop: 10 }}>{error}</p>}

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
              <button style={S.outlineBtn} onClick={copyReview}>{copied ? "✓ Copied!" : "📋 Copy Review"}</button>
              <button style={S.outlineBtn} onClick={() => runGenerate(true)}>🔄 Regenerate</button>
              <button
                style={{
                  ...S.outlineBtn,
                  borderColor: editing ? BLUE : BORDER,
                  color: editing ? BLUE : INK,
                  background: editing ? "#F3F5FD" : "#fff",
                }}
                onClick={() => setEditing((e) => !e)}
              >
                {editing ? "✓ Done Editing" : "✏️ Edit Review"}
              </button>
            </div>

            <button style={{ ...S.primaryBtn(false), marginTop: 16 }} onClick={postOnGoogle}>
              🚀 Post on Google
            </button>

            <p
              style={{
                marginTop: 18, marginBottom: 0, padding: "14px 16px",
                borderRadius: 12, background: BLUE_SOFT, color: "#3A4B8F",
                fontSize: 14, lineHeight: 1.55,
              }}
            >
              This review draft is generated from your answers. Please edit it if
              needed to ensure it accurately reflects your own experience before
              posting.
            </p>

            <div style={{ marginTop: 14, textAlign: "center" }}>
              <button
                style={{ background: "none", border: "none", color: MUTED, fontSize: 14, cursor: "pointer", textDecoration: "underline", fontFamily: SANS }}
                onClick={restart}
              >
                Start over
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={S.footer}><Sparkle size={15} /> Powered by AI · Your words, polished</div>
    </div>
  );
}
