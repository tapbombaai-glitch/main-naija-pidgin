import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getLagosRecordingWindow(now = new Date()) {
  const offset = 60 * 60 * 1000;
  const lagosNow = new Date(now.getTime() + offset);
  let start = Date.UTC(lagosNow.getUTCFullYear(), lagosNow.getUTCMonth(), lagosNow.getUTCDate(), 17, 0, 0);
  if (lagosNow.getUTCHours() < 17) start -= 24 * 60 * 60 * 1000;
  return { startIso: new Date(start - offset).toISOString() };
}

async function readWebmDuration(buf: Buffer): Promise<number | null> {
  try {
    const head = buf.subarray(0, Math.min(buf.length, 65536));
    for (let i = 0; i < head.length - 10; i++) {
      if (head[i] === 0x44 && head[i + 1] === 0x89) {
        const size = head[i + 2] & 0x7f;
        if (size === 4 || size === 8) {
          const val = size === 4 ? head.readFloatBE(i + 3) : head.readDoubleBE(i + 3);
          if (Number.isFinite(val) && val > 0 && val < 300) return val / 1000;
        }
      }
    }
    return null;
  } catch { return null; }
}

function invalid(message: string, status = 400) {
  return NextResponse.json(
    { success: false, rejected: true, code: "INVALID_RECORDING", status: "rejected", error: message },
    { status }
  );
}

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const token = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
    if (!token) return NextResponse.json({ success: false, error: "Login required" }, { status: 401 });

    const anon = createClient(supabaseUrl, supabaseKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user }, error: authErr } = await anon.auth.getUser(token);
    if (authErr || !user) return NextResponse.json({ success: false, error: "Session expired. Please logout and login again." }, { status: 401 });

    const admin = createClient(supabaseUrl, serviceKey);
    const form = await req.formData();
    const audio = form.get("audio") as File | null;
    const language = String(form.get("language") || "").toLowerCase();
    const text = String(form.get("text") || "").trim();

    if (!audio || audio.size === 0) return invalid("Audio file is empty. Please record again.");
    if (!["pidgin", "nigerian_english", "nigerian-voice"].includes(language)) return invalid("Unsupported audio format / language.");
    if (!text) return invalid("Recording text is missing. Please record again.");

    const normalizedLang = language === "nigerian-voice" ? "nigerian_english" : language;

    const { data: workerRow } = await admin.from("workers").select("id, worker_id, registered_language, language").eq("user_id", user.id).maybeSingle();
    const workerId = workerRow?.worker_id || workerRow?.id || user.id;

    const registered = String(workerRow?.registered_language || workerRow?.language || "").toLowerCase();
    if (registered) {
      const regNorm = registered === "nigerian-voice" ? "nigerian_english" : registered;
      if (["pidgin", "nigerian_english"].includes(regNorm) && regNorm !== normalizedLang) {
        return invalid(`You cannot submit for ${normalizedLang}. You are registered for ${regNorm}.`);
      }
    }

    const buf = Buffer.from(await audio.arrayBuffer());
    const duration = await readWebmDuration(buf);
    if (duration === null) return invalid("Could not verify recording duration. Please record again in Chrome and try again.");

    if (normalizedLang === "pidgin") {
      if (duration < 60 || duration > 65) return invalid(`Pidgin recording must be between 60 and 65 seconds. Server measured ${duration.toFixed(1)}s.`);
    } else {
      if (Math.round(duration) !== 60) return invalid(`Nigerian English recording must be exactly 60 seconds. Server measured ${duration.toFixed(1)}s.`);
    }

    const window = getLagosRecordingWindow();
    const limit = normalizedLang === "pidgin" ? 60 : 10;

    const { count, error: countErr } = await admin.from("recordings").select("id", { count: "exact", head: true }).eq("worker_id", workerId).eq("language", normalizedLang).gte("created_at", window.startIso);
    if (countErr) return NextResponse.json({ success: false, error: "Could not verify daily limit. Please try again." }, { status: 500 });
    if ((count || 0) >= limit) {
      return NextResponse.json(
        { success: false, rejected: false, code: "DAILY_LIMIT", error: `Daily limit has been reached. You have completed your ${limit} ${normalizedLang} recordings for today.` },
        { status: 429 }
      );
    }

    const fileName = `${workerId}/${Date.now()}-${Math.random().toString(36).slice(2)}.webm`;
    const { error: uploadErr } = await admin.storage.from("recordings").upload(fileName, buf, { contentType: "audio/webm", upsert: false });
    if (uploadErr) return NextResponse.json({ success: false, error: "Could not save recording. Please try again. Recording kept." }, { status: 500 });

    const { data: inserted, error: insertErr } = await admin.from("recordings").insert({
      worker_id: workerId,
      language: normalizedLang,
      text: text,
      audio_url: fileName,
      file_name: fileName,
      duration_seconds: duration,
      earnings: 0,
      status: "pending",
      is_approved: false,
      is_paid: false,
    }).select("id").single();

    if (insertErr || !inserted?.id) return NextResponse.json({ success: false, error: "Recording could not be saved. Please try again." }, { status: 500 });

    return NextResponse.json({ success: true, server_duration_seconds: duration, recording: { id: inserted.id } });
  } catch (e: any) {
    console.error("submit-recording error:", e);
    return NextResponse.json({ success: false, error: "Server error. Recording kept. Please try again." }, { status: 500 });
  }
}