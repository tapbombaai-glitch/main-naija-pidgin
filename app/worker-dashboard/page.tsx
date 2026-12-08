"use client";
import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";

type Lang = "pidgin" | "nigerian_english";

function getSupportedMime() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/mpeg", ""];
  for (const c of candidates) {
    try { if (c === "" || MediaRecorder.isTypeSupported(c)) return c; } catch {}
  }
  return "";
}

export default function WorkerDashboard() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [registeredLang, setRegisteredLang] = useState<Lang | null>(null);
  const [workerId, setWorkerId] = useState("...");
  const [uploading, setUploading] = useState(false);
  const [mimeType, setMimeType] = useState("");

  const [earnings, setEarnings] = useState({ total: 0, pending: 0, approved: 0, unpaid: 0 });
  const [bankDetails, setBankDetails] = useState({ bankName: "Opay", accountNumber: "", accountName: "" });
  const [verified, setVerified] = useState(false);
  const [showBankForm, setShowBankForm] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 4000); };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const sentences: Record<Lang, string> = {
    pidgin: "How you dey? I dey come now now.",
    nigerian_english: "Good morning, my name is Kingsley. I am a Warri boy and I am happy to be here today.",
  };

  const loadWorkerEarnings = async () => {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session) return;
    const response = await fetch("/api/worker/earnings", {
      method: "GET",
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok || !result.success) return;
    setEarnings({ total: result.total, pending: result.unpaid, approved: result.approved, unpaid: result.unpaid });
    if (result.worker_id) setWorkerId(result.worker_id);
    if (result.language) {
      const l = String(result.language).toLowerCase();
      if (l.includes("nigerian")) setRegisteredLang("nigerian_english");
      else if (l.includes("pidgin")) setRegisteredLang("pidgin");
    }
  };

  useEffect(() => {
    setMimeType(getSupportedMime());
    loadWorkerEarnings();
    const interval = setInterval(loadWorkerEarnings, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("gin_bank");
    if (saved) { try { const b = JSON.parse(saved); setBankDetails(b); if (b.accountNumber) setVerified(true); } catch {} }
  }, []);

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      return;
    }
    if (!registeredLang) { showToast("Loading your registered language..."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, sampleRate: 48000 } });
      streamRef.current = stream;
      const mime = getSupportedMime();
      const mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mime || "audio/webm" });
        setAudioBlob(blob);
        setAudioURL(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorder.start();
      setIsRecording(true);
      setAudioBlob(null); setAudioURL(null); setTimer(0);
      timerIntervalRef.current = setInterval(() => {
        setTimer((prev) => {
          const next = prev + 1;
          const max = registeredLang === "pidgin" ? 65 : 60;
          if (next >= max) {
            mediaRecorderRef.current?.stop();
            setIsRecording(false);
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          }
          return next;
        });
      }, 1000);
    } catch (err) { alert("Please allow microphone access to record."); console.error(err); }
  };

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const reRecord = () => { setAudioBlob(null); setAudioURL(null); setTimer(0); };
  const canSubmit = !!audioBlob && timer >= 60;

  const saveAndNext = async () => {
    if (!audioBlob || !registeredLang) return;
    if (timer < 60) { alert(`Must be at least 60 seconds. You recorded ${timer}s.`); return; }
    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { alert("Login required"); return; }
      const form = new FormData();
      form.append("audio", audioBlob, "recording.webm");
      form.append("language", registeredLang);
      form.append("text", sentences[registeredLang]);
      const res = await fetch("/api/worker/submit-recording", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: form,
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.error || "Upload failed");
      showToast(`✅ Submitted! Server measured ${Number(result.server_duration_seconds || timer).toFixed(1)}s. Waiting for Chairman approval.`);
      setAudioBlob(null); setAudioURL(null); setTimer(0);
      await loadWorkerEarnings();
    } catch (e: any) { showToast(`❌ ${e.message || "Could not submit"}`); }
    finally { setUploading(false); }
  };

  const handleWithdrawClick = () => {
    if (!verified || !bankDetails.accountNumber) { showToast("⚠️ Fix your account details first!"); setShowBankForm(true); return; }
    setShowWithdraw(true);
  };
  const saveBank = () => {
    if (!bankDetails.accountNumber || !bankDetails.accountName) { alert("Fill account number and account name"); return; }
    if (bankDetails.accountNumber.length !== 10) { alert("Account number must be 10 digits"); return; }
    setVerified(true);
    localStorage.setItem("gin_bank", JSON.stringify(bankDetails));
    setShowBankForm(false);
    showToast(`✅ Account Saved! ${bankDetails.bankName} ${bankDetails.accountNumber}`);
  };

  useEffect(() => { return () => { if (timerIntervalRef.current) clearInterval(timerIntervalRef.current); streamRef.current?.getTracks().forEach((t) => t.stop()); }; }, []);

  const langLabel = registeredLang === "nigerian_english" ? "Nigerian English" : registeredLang === "pidgin" ? "Pidgin" : "Loading...";

  return (
    <div className="min-h-screen bg-[#0A0F0A] text-white font-sans antialiased">
      {toast && <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-[#00E676] text-black px-4 py-2 rounded-full text-[12px] font-black z-[100] max-w-[300px] text-center">{toast}</div>}
      <div className="px-4 pb-8 max-w-[420px] mx-auto pt-2">
        <div className="flex items-center justify-between mb-4 mt-1">
          <div>
            <div className="flex items-center gap-2"><h1 className="text-[18px] font-black">Worker Dashboard</h1><span>🇳🇬</span></div>
            <p className="text-[12px] text-gray-400">Welcome, <span className="text-[#00C853] font-bold">{workerId}</span> <span className="inline-flex items-center gap-1 ml-1"><span className="w-2 h-2 bg-[#00C853] rounded-full animate-pulse"></span><span className="text-[#00C853] text-[10px]">Online</span></span></p>
          </div>
        </div>
        <div className="bg-[#121A12] border border-[#1F2F1F] rounded-2xl p-4 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-full bg-[#00C853]/20 flex items-center justify-center text-2xl">👤</div><div><div className="font-bold text-[13px]">{workerId}</div><div className="text-[10px] text-gray-400">📍 Location: Lagos</div><div className="text-[10px] text-gray-400">🎤 Language: {langLabel}</div></div></div>
          <div className="text-center"><div className="w-10 h-10 rounded-full bg-[#00C853]/20 flex items-center justify-center mb-1"><span className="text-[#00C853] font-bold text-sm">★</span></div><div className="text-[9px] text-[#00C853] font-bold">Pro Level</div></div>
        </div>
        <div className="bg-[#00C853] text-black rounded-xl py-2.5 px-3 text-center text-[12px] font-black mb-4">Your Language: {langLabel} {registeredLang ? "• Locked" : ""}</div>
        <div className="bg-[#121A12] border border-[#1F2F1F] rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-4"><span>🎤</span><h2 className="text-[12px] font-bold text-[#00C853]">Recording Studio</h2></div>
          <div className="text-center mb-6"><p className="text-[16px] font-bold leading-relaxed">{registeredLang ? sentences[registeredLang] : "Loading your language..."}</p></div>
          <div className="flex justify-center mb-4"><button onClick={toggleRecording} disabled={!registeredLang} className={`w-20 h-20 rounded-full flex items-center justify-center active:scale-95 disabled:opacity-40 ${isRecording ? "bg-red-600" : "bg-red-500"}`}>{isRecording ? <div className="w-8 h-8 bg-white rounded-sm"></div> : <div className="w-8 h-8 rounded-full bg-red-700"></div>}</button></div>
          <div className="text-center font-mono text-[12px] mb-1">{formatTime(timer)} / {registeredLang === "pidgin" ? "01:05" : "01:00"}</div>
          <div className="text-center text-[10px] text-gray-400 mb-4">{timer < 60 ? `Record at least 60s - ${60 - timer}s remaining` : "✅ 60s reached - you fit submit"}</div>
          {audioURL && (<div className="mb-4"><audio controls src={audioURL} className="w-full rounded-lg" /></div>)}
          <div className="flex gap-3"><button onClick={reRecord} disabled={!audioURL && !isRecording} className="flex-1 border border-[#2A3F2A] text-gray-300 text-[11px] font-bold py-3 rounded-xl disabled:opacity-40">↺ Re-record</button><button onClick={saveAndNext} disabled={!canSubmit || uploading} className="flex-1 bg-[#00C853] text-black text-[11px] font-black py-3 rounded-xl disabled:opacity-40">{uploading ? "Uploading..." : "↑ Submit for Approval"}</button></div>
          <p className="text-[10px] text-gray-400 text-center mt-2">You go get ₦30 after Chairman approves eligible recording. {mimeType ? `Format: ${mimeType}` : ""}</p>
        </div>
        <div className="rounded-2xl p-4 mb-3 border-2 bg-[#121A12] border-[#00C853]">
          <div className="flex justify-between"><div><div className="text-[11px] text-gray-400">TOTAL LIFETIME EARNINGS</div><div className="text-[22px] font-black">₦{earnings.total.toLocaleString()}</div><div className="text-[10px] text-gray-400">Never resets after payment</div></div><div className="text-right"><div className="text-[11px] text-gray-400">CURRENT UNPAID BALANCE</div><div className="text-[18px] font-black text-[#00E676]">₦{earnings.unpaid.toLocaleString()}</div><div className="text-[10px] text-gray-400">Approved {earnings.approved} • Pending ₦{earnings.pending.toLocaleString()}</div></div></div>
          {!verified ? (<button onClick={() => setShowBankForm(true)} className="w-full mt-3 bg-[#FFC107] text-black font-black py-3 rounded-xl text-[12px]">🔦 FIX ACCOUNT DETAILS + SAVE →</button>) : (<button onClick={() => setShowBankForm(true)} className="w-full mt-3 bg-[#1E2F1E] border border-[#2A4A2A] text-gray-300 font-bold py-2.5 rounded-xl text-[11px]">✏️ Edit Account Details</button>)}
          {verified && (<div className="mt-3 bg-[#0A0F0A] rounded-xl p-3 border border-[#1E2F4A]"><div className="flex justify-between text-[11px]"><span className="text-gray-400">Unpaid Balance</span><span className="text-[#00E676] font-bold">₦{earnings.unpaid.toLocaleString()}</span></div><button onClick={handleWithdrawClick} className="w-full mt-3 py-3 rounded-xl font-black text-[12px] bg-[#4A5AFF] text-white">💰 WITHDRAW</button><p className="text-[10px] text-gray-400 text-center mt-2">Withdrawal go through Chairman - no fake request</p></div>)}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => showToast(`Lifetime: ₦${earnings.total.toLocaleString()} • Unpaid: ₦${earnings.unpaid.toLocaleString()}`)} className="bg-[#121A12] border border-[#1F2F1F] rounded-xl py-3 flex flex-col items-center gap-1"><span>📊</span><span className="text-[10px] text-gray-300">Earnings</span></button>
          <button className="bg-[#00C853] text-black rounded-xl py-3 flex flex-col items-center gap-1 font-bold"><span>👑</span><span className="text-[10px]">Levels</span></button>
          <button onClick={handleWithdrawClick} className="bg-[#121A12] border border-[#1F2F1F] rounded-xl py-3 flex flex-col items-center gap-1"><span>💳</span><span className="text-[10px] text-gray-300">Withdraw</span></button>
        </div>
      </div>
      {showBankForm && (<div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-[70]"><div className="bg-[#0F1F0F] border-2 border-[#FFC107] rounded-2xl p-4 w-full max-w-[360px]"><div className="flex justify-between mb-1"><b>🔦 FIX ACCOUNT DETAILS</b><button onClick={() => setShowBankForm(false)} className="bg-[#1E2F1E] w-7 h-7 rounded-full">✕</button></div><div className="flex flex-col gap-2"><label className="text-[10px] text-gray-400">Bank Name</label><select value={bankDetails.bankName} onChange={e => setBankDetails({ ...bankDetails, bankName: e.target.value })} className="bg-[#1A2A1A] border border-[#2A4A2A] rounded-lg p-3 text-white"><option>Opay</option><option>Moniepoint</option><option>PalmPay</option><option>Kuda</option><option>First Bank</option><option>GTB</option><option>Access</option><option>UBA</option><option>Zenith</option></select><label className="text-[10px] text-gray-400">Account Number (10 digits)</label><input value={bankDetails.accountNumber} onChange={e => setBankDetails({ ...bankDetails, accountNumber: e.target.value.replace(/\D/g, "").slice(0, 10) })} className="bg-[#1A2A1A] border border-[#FFC107] rounded-lg p-3 text-white" /><label className="text-[10px] text-gray-400">Account Name</label><input value={bankDetails.accountName} onChange={e => setBankDetails({ ...bankDetails, accountName: e.target.value })} className="bg-[#1A2A1A] border border-[#2A4A2A] rounded-lg p-3 text-white" /><button onClick={saveBank} className="bg-[#00E676] text-black rounded-lg p-3 font-black mt-1">✅ CHECK + SAVE ACCOUNT DETAILS</button></div></div></div>)}
      {showWithdraw && (<div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[70]"><div className="bg-[#0F1F0F] border border-[#1E2F1E] rounded-2xl p-5 w-full max-w-[360px]"><div className="flex justify-between mb-3"><b>Withdraw</b><button onClick={() => setShowWithdraw(false)} className="text-gray-400">✕</button></div><div className="text-center"><div className="text-[34px] font-black">₦{earnings.unpaid.toLocaleString()}.00</div><div className="text-[11px] text-gray-400">Unpaid Balance</div></div><div className="mt-3 bg-gradient-to-r from-[#6A7CFF] to-[#4A5AFF] rounded-2xl p-3"><div className="text-[10px] text-white/70">Saved Account</div><div className="text-[18px] font-black">₦ {earnings.unpaid.toLocaleString()}.00</div><div className="flex justify-between text-[11px] text-white/80 mt-2"><span>•••• {bankDetails.accountNumber ? bankDetails.accountNumber.slice(-4) : "0212"}</span><span>{bankDetails.bankName}</span></div><div className="text-[10px] text-white/70">{bankDetails.accountName}</div></div><p className="text-[11px] text-gray-400 text-center mt-3">To withdraw, contact Chairman with your Worker ID and Unpaid Balance. Chairman go verify and pay manually. No automatic deduction yet.</p><button onClick={() => setShowWithdraw(false)} className="mt-4 w-full rounded-full py-3 font-black bg-[#4A5AFF] text-white">Got it</button></div></div>)}
    </div>
  );
}