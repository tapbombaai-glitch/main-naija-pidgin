"use client";

import { useState, useRef } from "react";
import Link from "next/link";

const WHATSAPP_COMMUNITY_LINK =
  "https://chat.whatsapp.com/DM0KpQtO6MhAmrbnTFZ0Kj?s=cl&p=a&mlu=4&ilr=4&iam=2";

// UPGRADED - Real voice + Fallback robot with different pitch per phrase
const DEMO_TRANSLATIONS = [
  { en: "How much is the delivery?", pidgin: "How much be delivery?", audio: "/voices/WA0024.opus", pitch: 0.8, rate: 0.95 },
  { en: "How much is this?", pidgin: "How much be this?", audio: "/voices/WA0025.opus", pitch: 1.3, rate: 1.05 },
  { en: "I want to buy", pidgin: "I wan buy", audio: "/voices/WA0027.opus", pitch: 0.7, rate: 0.9 },
  { en: "I have sent the money", pidgin: "I don send the money", audio: "/voices/WA0028.opus", pitch: 1.1, rate: 1.0 },
  { en: "Can you deliver to Port Harcourt?", pidgin: "You fit deliver to Port Harcourt?", audio: "/voices/WA0029.opus", pitch: 1.4, rate: 1.1 },
  { en: "Good morning", pidgin: "Good morning, how you dey?", audio: "/voices/WA0030.opus", pitch: 0.9, rate: 0.95 },
  { en: "Thank you very much", pidgin: "Thank you well well", audio: "/voices/WA0031.opus", pitch: 1.2, rate: 1.0 },
  { en: "What is the price?", pidgin: "Wetin be the price?", audio: "/voices/WA0032.opus", pitch: 0.8, rate: 1.05 },
  { en: "Please reduce it a little", pidgin: "Abeg reduce am small", audio: "/voices/WA0033.opus", pitch: 1.0, rate: 0.9 },
  { en: "Is it still available?", pidgin: "E still dey available?", audio: "/voices/WA0034.opus", pitch: 1.3, rate: 1.0 },
  { en: "I will send it right now", pidgin: "I go send am now now", audio: "/voices/WA0036.opus", pitch: 0.9, rate: 1.1 },
];

type Translation = {
  en: string;
  pidgin: string;
  audio: string;
  pitch: number;
  rate: number;
};

export default function MarketplaceDemo() {
  const [input, setInput] = useState("How much is the delivery?");
  const [result, setResult] = useState<Translation>(DEMO_TRANSLATIONS[0]);
  const [notFound, setNotFound] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function findTranslation(text: string) {
    const q = text.toLowerCase().trim();
    if (!q) return null;
    return DEMO_TRANSLATIONS.find((item) => item.en.toLowerCase().trim() === q) || null;
  }

  function handleTranslate() {
    const found = findTranslation(input);
    if (found) {
      setResult(found);
      setNotFound(false);
      playVoice(found);
    } else {
      setNotFound(true);
    }
  }

  // UPGRADED PLAY - Try real file, if e fail, use robot with different voice
  function playVoice(item: Translation) {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setPlaying(item.en);

    const audio = new Audio(item.audio);
    audioRef.current = audio;
    audio.onended = () => setPlaying(null);

    // If real file no dey, no alert, just use robot voice
    audio.onerror = () => {
      playRobotVoice(item);
    };

    audio.play().catch(() => {
      playRobotVoice(item);
    });

    // Safety: if after 1.5s e never play, use robot
    setTimeout(() => {
      if (audioRef.current === audio && audio.paused && !audio.ended) {
        playRobotVoice(item);
      }
    }, 1500);
  }

  function playRobotVoice(item: Translation) {
    try {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setPlaying(null);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(item.pidgin);
      utter.lang = "en-NG";
      utter.pitch = item.pitch;
      utter.rate = item.rate;
      utter.volume = 1;
      utter.onend = () => setPlaying(null);
      utter.onerror = () => setPlaying(null);
      window.speechSynthesis.speak(utter);
    } catch {
      setPlaying(null);
    }
  }

  function handleCardClick(item: Translation) {
    setInput(item.en);
    setResult(item);
    setNotFound(false);
    playVoice(item);
  }

  return (
    <div style={{ background: "#080C08", minHeight: "100vh", width: "100%", padding: "8px" }}>
      <div style={{ maxWidth: "420px", margin: "0 auto", border: "2px solid #1A231A", borderRadius: "28px", background: "#050A05", padding: "12px" }}>
        {/* HEADER */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 2px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ background: "white", borderRadius: "4px", width: "28px", height: "20px", display: "flex", overflow: "hidden" }}>
              <div style={{ flex: 1, background: "#008751" }} />
              <div style={{ flex: 1, background: "white" }} />
              <div style={{ flex: 1, background: "#008751" }} />
            </div>
            <div style={{ fontWeight: "900", color: "white", fontSize: "15px" }}>MAIN NAIJA PIDGIN</div>
          </div>
          <div style={{ background: "#14301A", border: "1px solid #1E4D2B", color: "#A5D6A7", fontSize: "9px", fontWeight: "800", padding: "6px 10px", borderRadius: "20px" }}>FREE DEMO</div>
        </div>

        {/* TITLE BOX */}
        <div style={{ marginTop: "12px", background: "#121C12", borderRadius: "14px", padding: "14px", border: "1px solid #1E2F1E", textAlign: "center" }}>
          <div style={{ fontSize: "22px", fontWeight: "900", color: "white" }}>🇳🇬 Try Naija Pidgin FREE</div>
          <div style={{ fontSize: "11px", color: "#9E9E9E", marginTop: "4px" }}>Type English → See Pidgin → Hear Voice</div>
          <div style={{ display: "inline-block", marginTop: "8px", background: "#FFD700", color: "black", fontSize: "10px", fontWeight: "900", padding: "5px 10px", borderRadius: "20px" }}>✨ UPGRADED VOICE - MUST PLAY NOW</div>
        </div>

        {/* ENGLISH INPUT */}
        <div style={{ marginTop: "14px" }}>
          <div style={{ color: "#A5D6A7", fontSize: "10px", fontWeight: "900" }}>✍️ ENGLISH INPUT</div>
          <input
            value={input}
            onChange={(e) => { setInput(e.target.value); setNotFound(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") handleTranslate(); }}
            placeholder="Type English e.g. How much is the delivery?"
            style={{ width: "100%", boxSizing: "border-box", background: "#0E180E", border: "1px solid #294329", color: "white", padding: "14px", borderRadius: "10px", outline: "none", fontSize: "14px", marginTop: "6px" }}
          />
          <button type="button" onClick={handleTranslate} style={{ width: "100%", marginTop: "10px", background: "#00C853", color: "white", border: "none", padding: "14px", borderRadius: "10px", fontSize: "13px", fontWeight: "900", cursor: "pointer" }}>
            TRANSLATE TO PIDGIN →
          </button>
        </div>

        {/* RESULT BOX */}
        {result && !notFound && (
          <div style={{ marginTop: "12px", background: "#0F1A0F", border: "1.5px solid #00E676", borderRadius: "14px", padding: "14px" }}>
            <div style={{ fontSize: "10px", color: "#81C784", fontWeight: "900" }}>ENGLISH:</div>
            <div style={{ fontSize: "13px", color: "#BDBDBD", marginTop: "3px" }}>{result.en}</div>
            <div style={{ fontSize: "10px", color: "#81C784", fontWeight: "900", marginTop: "10px" }}>PIDGIN RESULT:</div>
            <div style={{ fontSize: "20px", fontWeight: "900", color: "white", marginTop: "3px", lineHeight: "1.3" }}>{result.pidgin}</div>
            <button type="button" onClick={() => playVoice(result)} style={{ width: "100%", marginTop: "12px", background: "#FF6B00", color: "white", border: "none", padding: "13px", borderRadius: "10px", fontSize: "14px", fontWeight: "900", cursor: "pointer" }}>
              {playing === result.en ? "⏸️ PLAYING..." : "🔊 LISTEN"}
            </button>
          </div>
        )}

        {/* NOT FOUND */}
        {notFound && (
          <div style={{ marginTop: "12px", background: "#351414", border: "1px solid #6D2929", color: "#FF8A80", padding: "12px", borderRadius: "10px", fontSize: "11px", fontWeight: "700", lineHeight: "1.5" }}>
            No be that one for this free demo yet.<br />Try one of the phrases below.
          </div>
        )}

        {/* WHATSAPP COMMUNITY */}
        <a href={WHATSAPP_COMMUNITY_LINK} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginTop: "12px", background: "#0B2A18", border: "1.5px solid #00E676", borderRadius: "12px", padding: "13px", textDecoration: "none", color: "white" }}>
          <div>
            <div style={{ fontSize: "12px", fontWeight: "900", color: "#00E676" }}>🇳🇬 JOIN MAIN NAIJA PIDGIN COMMUNITY</div>
            <div style={{ fontSize: "9px", color: "#A5D6A7", marginTop: "3px" }}>Meet other users, get updates & follow the project</div>
          </div>
          <div style={{ background: "#00C853", color: "white", padding: "8px 11px", borderRadius: "8px", fontSize: "9px", fontWeight: "900", flexShrink: 0 }}>JOIN →</div>
        </a>

        {/* LIST TO TEST */}
        <div style={{ marginTop: "16px" }}>
          <div style={{ fontSize: "15px", fontWeight: "900", color: "white" }}>🔥 Tap To Test — Upgraded Voice</div>
          <div style={{ fontSize: "10px", color: "#888", marginTop: "2px" }}>Free demo • No login • Voice must play</div>
          {DEMO_TRANSLATIONS.map((item, index) => (
            <div key={index} style={{ background: "#121C12", border: "1px solid #1E2F1E", borderRadius: "12px", padding: "12px", marginTop: "8px" }}>
              <div style={{ fontSize: "12px", fontWeight: "800", color: "white" }}>English: {item.en}</div>
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#00E676", marginTop: "4px" }}>👉 Pidgin: {item.pidgin}</div>
              <button type="button" onClick={() => handleCardClick(item)} style={{ width: "100%", marginTop: "8px", background: "#14301A", color: "#00E676", border: "1px solid #245C2D", padding: "10px", borderRadius: "8px", fontSize: "12px", fontWeight: "900", cursor: "pointer" }}>
                {playing === item.en ? "⏸️ PLAYING..." : "🔊 LISTEN"}
              </button>
            </div>
          ))}
        </div>

        <Link href="/marketplace" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", marginTop: "16px", background: "white", color: "#000", padding: "14px", borderRadius: "12px", fontSize: "13px", fontWeight: "900", textDecoration: "none" }}>
          Go to Full Marketplace → Buy Credits
        </Link>

        <div style={{ textAlign: "center", fontSize: "9px", color: "#555", marginTop: "10px", lineHeight: "1.5" }}>
          Upgraded voice dey here now — sound must play.
          <br />
          Full real Naija voice dey inside Main Marketplace.
        </div>
      </div>
    </div>
  );
}