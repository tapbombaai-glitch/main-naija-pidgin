import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function getLagosRecordingWindow(now = new Date()) {
  const offset = 60 * 60 * 1000;
  const lagosNow = new Date(now.getTime() + offset);

  let start = Date.UTC(
    lagosNow.getUTCFullYear(),
    lagosNow.getUTCMonth(),
    lagosNow.getUTCDate(),
    17,
    0,
    0
  );

  if (lagosNow.getUTCHours() < 17) {
    start -= 24 * 60 * 60 * 1000;
  }

  return {
    startIso: new Date(start - offset).toISOString(),
  };
}

function invalid(message: string, status = 400) {
  return NextResponse.json(
    {
      success: false,
      rejected: true,
      code: "INVALID_RECORDING",
      status: "rejected",
      error: message,
    },
    { status }
  );
}

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey || !serviceKey) {
      console.error("Missing Supabase environment variables.");

      return NextResponse.json(
        { success: false, error: "Server configuration error." },
        { status: 500 }
      );
    }

    const token = (req.headers.get("authorization") || "")
      .replace(/^Bearer\s+/i, "")
      .trim();

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Login required." },
        { status: 401 }
      );
    }

    const anon = createClient(supabaseUrl, supabaseKey);

    const {
      data: { user },
      error: authErr,
    } = await anon.auth.getUser(token);

    if (authErr || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Session expired. Please logout and login again.",
        },
        { status: 401 }
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const form = await req.formData();

    const audio = form.get("audio");
    const language = String(form.get("language") || "").toLowerCase();
    const text = String(form.get("text") || "").trim();
    const durationSeconds = Number(form.get("duration_seconds") || form.get("client_duration"));

    if (!(audio instanceof File) || audio.size === 0) {
      return invalid("Audio file is empty. Please record again.");
    }

    if (audio.size < 10000) {
      return invalid("Recording file is too small. Please record again.");
    }

    if (
      !["pidgin", "nigerian_english", "nigerian-voice"].includes(language)
    ) {
      return invalid("Unsupported recording language.");
    }

    if (!text) {
      return invalid("Recording text is missing. Please record again.");
    }

    const normalizedLang =
      language === "nigerian-voice" ? "nigerian_english" : language;

    if (
      !Number.isFinite(durationSeconds) ||
      durationSeconds <= 0 ||
      durationSeconds > 120
    ) {
      return invalid("Recording duration could not be verified. Please record again.");
    }

    // Pidgin: minimum 60 seconds, maximum 65 seconds.
    if (normalizedLang === "pidgin") {
      if (durationSeconds < 60 || durationSeconds > 65) {
        return invalid(
          `Pidgin recording must be between 60 and 65 seconds. Measured ${durationSeconds.toFixed(1)} seconds.`
        );
      }
    }

    // Nigerian English: allow a small timing tolerance around 60 seconds.
    if (normalizedLang === "nigerian_english") {
      if (durationSeconds < 59.5 || durationSeconds > 61.5) {
        return invalid(
          `Nigerian English recording must be approximately 60 seconds. Measured ${durationSeconds.toFixed(1)} seconds.`
        );
      }
    }

    // FIXED: Use real Supabase columns only - auth_user_id, worker_id, language
    const {
      data: workerRow,
      error: workerError,
    } = await admin
      .from("workers")
      .select("worker_id, language")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (workerError) {
      console.error("Worker lookup error:", workerError.message);

      return NextResponse.json(
        { success: false, error: "Could not verify your worker account." },
        { status: 500 }
      );
    }

    if (!workerRow) {
      return NextResponse.json(
        { success: false, error: "Worker account not found. Please login again." },
        { status: 403 }
      );
    }

    // FIXED: No workerRow.id, no registered_language
    const workerId = workerRow.worker_id;

    const registered = String(
      workerRow.language || ""
    ).toLowerCase();

    if (registered) {
      const regNorm =
        registered === "nigerian-voice" ? "nigerian_english" : registered;

      if (
        ["pidgin", "nigerian_english"].includes(regNorm) &&
        regNorm !== normalizedLang
      ) {
        return invalid(
          `You cannot submit for ${normalizedLang}. You are registered for ${regNorm}.`,
          403
        );
      }
    }

    const buf = Buffer.from(await audio.arrayBuffer());

    if (buf.length === 0) {
      return invalid("Recording file is empty.");
    }

    // Check that the uploaded file is WebM.
    if (
      buf.length < 4 ||
      buf[0] !== 0x1a ||
      buf[1] !== 0x45 ||
      buf[2] !== 0xdf ||
      buf[3] !== 0xa3
    ) {
      return invalid("Invalid audio recording format. Please record again.");
    }

    const window = getLagosRecordingWindow();

    const limit = normalizedLang === "pidgin" ? 60 : 10;

    const {
      count,
      error: countErr,
    } = await admin
      .from("recordings")
      .select("id", { count: "exact", head: true })
      .eq("worker_id", workerId)
      .eq("language", normalizedLang)
      .gte("created_at", window.startIso);

    if (countErr) {
      console.error("Daily recording count error:", countErr.message);

      return NextResponse.json(
        {
          success: false,
          error: "Could not verify daily limit. Please try again.",
        },
        { status: 500 }
      );
    }

    if ((count || 0) >= limit) {
      return NextResponse.json(
        {
          success: false,
          rejected: false,
          code: "DAILY_LIMIT",
          error: `Daily limit has been reached. You have completed your ${limit} ${normalizedLang} recordings for today.`,
        },
        { status: 429 }
      );
    }

    const fileName =
      `${workerId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.webm`;

    const { error: uploadErr } = await admin.storage
      .from("recordings")
      .upload(fileName, buf, {
        contentType: "audio/webm",
        upsert: false,
      });

    if (uploadErr) {
      console.error("Recording upload error:", uploadErr.message);

      return NextResponse.json(
        {
          success: false,
          error: "Could not save recording. Please try again. Recording kept.",
        },
        { status: 500 }
      );
    }

    const {
      data: inserted,
      error: insertErr,
    } = await admin
      .from("recordings")
      .insert({
        worker_id: workerId,
        language: normalizedLang,
        text,
        audio_url: fileName,
        file_name: fileName,
        duration_seconds: durationSeconds,
        earnings: 0,
        status: "pending",
        is_approved: false,
        is_paid: false,
      })
      .select("id")
      .single();

    if (insertErr || !inserted?.id) {
      console.error("Recording database insert error:", insertErr?.message);

      // Remove the uploaded file if the database insert failed.
      await admin.storage.from("recordings").remove([fileName]);

      return NextResponse.json(
        {
          success: false,
          error: "Recording could not be saved. Please try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      server_duration_seconds: durationSeconds,
      recording: {
        id: inserted.id,
      },
    });
  } catch (error: any) {
    console.error("submit-recording error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Server error. Recording kept. Please try again.",
      },
      { status: 500 }
    );
  }
}