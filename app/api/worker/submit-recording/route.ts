import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

export const runtime = "nodejs";

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL;

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing Supabase server environment variables");
}

const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

const BUCKET = "voice-clips";

const PIDGIN_DAILY_LIMIT = 30;
const NIGERIAN_ENGLISH_DAILY_LIMIT = 10;

const PIDGIN_MIN_SECONDS = 60;
const PIDGIN_MAX_SECONDS = 65;

const NIGERIAN_ENGLISH_TARGET_SECONDS = 60;

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const CHAIRMAN_EMAIL = "tapbomba.ai@gmail.com";

type NormalizedLanguage = "pidgin" | "nigerian_english";

function errorResponse(status: number, error: string) {
  return NextResponse.json(
    { success: false, error },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

function normalizeLanguage(
  value: string
): NormalizedLanguage | null {
  const language = value.trim().toLowerCase();

  if (
    language === "pidgin" ||
    language === "main_naija_pidgin"
  ) {
    return "pidgin";
  }

  if (
    language === "nigerian_english" ||
    language === "nigerian-voice"
  ) {
    return "nigerian_english";
  }

  return null;
}

/* =========================================
   LAGOS RECORDING DAY
========================================= */

function getLagosRecordingDayStart(): Date {
  const now = new Date();

  const lagosParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const getPart = (type: string) =>
    lagosParts.find((p) => p.type === type)?.value || "0";

  let year = Number(getPart("year"));
  let month = Number(getPart("month"));
  let day = Number(getPart("day"));

  const hour = Number(getPart("hour"));

  if (hour < 17) {
    const previousDay = new Date(
      Date.UTC(year, month - 1, day)
    );

    previousDay.setUTCDate(previousDay.getUTCDate() - 1);

    year = previousDay.getUTCFullYear();
    month = previousDay.getUTCMonth() + 1;
    day = previousDay.getUTCDate();
  }

  return new Date(
    Date.UTC(year, month - 1, day, 16, 0, 0, 0)
  );
}

/* =========================================
   WEBM DURATION VERIFICATION
========================================= */

function readWebmDuration(buffer: Buffer): number | null {
  const EBML_ID = 0x1a45dfa3;

  if (
    buffer.length < 4 ||
    buffer.readUInt32BE(0) !== EBML_ID
  ) {
    return null;
  }

  let timecodeScale = 1_000_000;
  let durationRaw: number | null = null;

  let clusterTimecode = 0;
  let maxBlockEnd: number | null = null;

  function readVint(
    offset: number,
    forSize = false
  ): {
    value: number;
    length: number;
    unknown: boolean;
  } | null {
    if (offset >= buffer.length) return null;

    const first = buffer[offset];

    let mask = 0x80;
    let length = 1;

    while (length <= 8 && (first & mask) === 0) {
      mask >>= 1;
      length++;
    }

    if (
      length > 8 ||
      offset + length > buffer.length
    ) {
      return null;
    }

    let value = forSize
      ? first & (mask - 1)
      : first;

    for (let i = 1; i < length; i++) {
      value = value * 256 + buffer[offset + i];
    }

    const unknown =
      forSize &&
      value === Math.pow(2, 7 * length) - 1;

    return {
      value,
      length,
      unknown,
    };
  }

  function readElementId(
    offset: number
  ): {
    value: number;
    length: number;
  } | null {
    if (offset >= buffer.length) return null;

    const first = buffer[offset];

    let mask = 0x80;
    let length = 1;

    while (length <= 4 && (first & mask) === 0) {
      mask >>= 1;
      length++;
    }

    if (
      length > 4 ||
      offset + length > buffer.length
    ) {
      return null;
    }

    let value = 0;

    for (let i = 0; i < length; i++) {
      value = value * 256 + buffer[offset + i];
    }

    return { value, length };
  }

  function readUnsigned(
    offset: number,
    length: number
  ): number | null {
    if (
      length < 1 ||
      length > 8 ||
      offset < 0 ||
      offset + length > buffer.length
    ) {
      return null;
    }

    let value = 0;

    for (let i = 0; i < length; i++) {
      value = value * 256 + buffer[offset + i];
    }

    return value;
  }

  function readFloat(
    offset: number,
    length: number
  ): number | null {
    if (offset + length > buffer.length) {
      return null;
    }

    if (length === 4) {
      return buffer.readFloatBE(offset);
    }

    if (length === 8) {
      return buffer.readDoubleBE(offset);
    }

    return null;
  }

  // Estimate the duration of a single Opus packet
  // using its TOC byte.
  function getOpusPacketDuration(
    offset: number,
    length: number
  ): number | null {
    if (length < 1 || offset >= buffer.length) {
      return null;
    }

    const toc = buffer[offset];

    const config = toc >> 3;
    const frameCode = toc & 0x03;

    let frameDuration: number;

    if (config >= 16) {
      frameDuration =
        0.0025 * Math.pow(2, config & 0x03);
    } else if (config >= 12) {
      frameDuration =
        0.01 * Math.pow(2, config & 0x01);
    } else {
      const durations = [0.01, 0.02, 0.04, 0.06];
      frameDuration = durations[config & 0x03];
    }

    let frameCount = 1;

    if (frameCode === 1 || frameCode === 2) {
      frameCount = 2;
    } else if (frameCode === 3) {
      if (length < 2) return null;

      frameCount = buffer[offset + 1] & 0x3f;
    }

    if (frameCount < 1 || frameCount > 48) {
      return null;
    }

    const duration = frameDuration * frameCount;

    if (duration > 0.12) {
      return null;
    }

    return duration;
  }

  function readSimpleBlock(
    start: number,
    end: number
  ) {
    const track = readVint(start);

    if (!track) return;

    const relativeOffset = start + track.length;

    if (relativeOffset + 3 > end) return;

    const relativeTimecode =
      buffer.readInt16BE(relativeOffset);

    const flags = buffer[relativeOffset + 2];

    const packetStart = relativeOffset + 3;
    const packetLength = end - packetStart;

    if (packetLength <= 0) return;

    // Laced blocks need separate packet parsing.
    // Do not pretend their duration is verified.
    const lacing = (flags & 0x06) !== 0;

    let packetDuration: number | null = null;

    if (!lacing) {
      packetDuration = getOpusPacketDuration(
        packetStart,
        packetLength
      );
    }

    // If packet duration cannot be decoded,
    // use a conservative 20ms estimate for an Opus packet.
    if (packetDuration === null) {
      packetDuration = 0.02;
    }

    const timestamp =
      clusterTimecode + relativeTimecode;

    if (timestamp < 0) return;

    const blockEnd = timestamp +
      (packetDuration * 1_000_000_000) /
        timecodeScale;

    if (
      maxBlockEnd === null ||
      blockEnd > maxBlockEnd
    ) {
      maxBlockEnd = blockEnd;
    }
  }

  const masterElements = new Set([
    0x18538067, // Segment
    0x1549a966, // Info
    0x1f43b675, // Cluster
    0x1654ae6b, // Tracks
    0xae,       // TrackEntry
    0xe0,       // Video
    0xe1,       // Audio
    0xa0,       // BlockGroup
  ]);

  function scan(
    start: number,
    end: number,
    depth = 0
  ) {
    if (depth > 12) return;

    let offset = start;

    while (
      offset + 2 <= end &&
      offset + 2 <= buffer.length
    ) {
      const elementId = readElementId(offset);

      if (!elementId) break;

      offset += elementId.length;

      const sizeInfo = readVint(offset, true);

      if (!sizeInfo) break;

      offset += sizeInfo.length;

      const dataStart = offset;

      const dataEnd = sizeInfo.unknown
        ? end
        : dataStart + sizeInfo.value;

      if (
        dataEnd > end ||
        dataEnd > buffer.length ||
        dataEnd < dataStart
      ) {
        break;
      }

      const id = elementId.value;
      const size = dataEnd - dataStart;

      if (id === 0x2ad7b1) {
        const value = readUnsigned(dataStart, size);

        if (value && value > 0) {
          timecodeScale = value;
        }
      }

      if (id === 0x4489) {
        const value = readFloat(dataStart, size);

        if (
          value !== null &&
          Number.isFinite(value) &&
          value > 0
        ) {
          durationRaw = value;
        }
      }

      if (id === 0xe7) {
        const value = readUnsigned(dataStart, size);

        if (value !== null) {
          clusterTimecode = value;
        }
      }

      if (id === 0xa3) {
        readSimpleBlock(dataStart, dataEnd);
      }

      if (masterElements.has(id)) {
        scan(dataStart, dataEnd, depth + 1);
      }

      if (dataEnd <= offset) break;

      offset = dataEnd;

      if (sizeInfo.unknown) {
        break;
      }
    }
  }

  scan(0, Math.min(buffer.length, 25 * 1024 * 1024));

  // Primary verification: official WebM Duration.
  if (
    durationRaw !== null &&
    Number.isFinite(durationRaw) &&
    durationRaw > 0
  ) {
    const seconds =
      (durationRaw * timecodeScale) / 1_000_000_000;

    if (
      Number.isFinite(seconds) &&
      seconds > 0 &&
      seconds < 600
    ) {
      return seconds;
    }
  }

  // Fallback: use the latest audio block timestamp
  // plus its estimated packet duration.
  if (
    maxBlockEnd !== null &&
    Number.isFinite(maxBlockEnd)
  ) {
    const seconds =
      (maxBlockEnd * timecodeScale) / 1_000_000_000;

    if (
      Number.isFinite(seconds) &&
      seconds > 0 &&
      seconds < 600
    ) {
      return seconds;
    }
  }

  return null;
}

/* =========================================
   AUTHENTICATED WORKER
========================================= */

async function getAuthenticatedWorker(req: NextRequest) {
  const authHeader =
    req.headers.get("authorization") || "";

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    return {
      error: errorResponse(401, "Login required"),
    };
  }

  const {
    data: userData,
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);

  if (authError || !userData.user) {
    return {
      error: errorResponse(
        401,
        "Invalid or expired login session"
      ),
    };
  }

  const user = userData.user;

  const email = (user.email || "")
    .trim()
    .toLowerCase();

  if (email === CHAIRMAN_EMAIL) {
    return {
      error: errorResponse(
        403,
        "Chairman account cannot submit worker recordings"
      ),
    };
  }

  const {
    data: worker,
    error: workerError,
  } = await supabaseAdmin
    .from("workers")
    .select("worker_id,auth_user_id,email,language")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (workerError) {
    console.error(
      "Worker lookup error:",
      workerError.message
    );

    return {
      error: errorResponse(
        500,
        "Could not verify worker account"
      ),
    };
  }

  if (!worker) {
    return {
      error: errorResponse(
        403,
        "Worker account not found"
      ),
    };
  }

  if (worker.auth_user_id !== user.id) {
    return {
      error: errorResponse(
        403,
        "Worker ownership could not be verified"
      ),
    };
  }

  return {
    user,
    worker,
  };
}

/* =========================================
   RECORDING SUBMISSION
========================================= */

export async function POST(req: NextRequest) {
  try {
    const authResult = await getAuthenticatedWorker(req);

    if ("error" in authResult) {
      return authResult.error;
    }

    const { worker } = authResult;

    const formData = await req.formData();

    const audio = formData.get("audio");
    const languageValue = formData.get("language");
    const textValue = formData.get("text");

    if (!(audio instanceof File)) {
      return errorResponse(
        400,
        "Audio file is required"
      );
    }

    if (typeof languageValue !== "string") {
      return errorResponse(
        400,
        "Language is required"
      );
    }

    const language = normalizeLanguage(languageValue);

    if (!language) {
      return errorResponse(
        400,
        "Unsupported recording language"
      );
    }

    // FIX 1: STRICT WORKER LANGUAGE PROTECTION

    const workerLanguage = normalizeLanguage(
      String(worker.language || "")
    );

    if (!workerLanguage) {
      return errorResponse(
        403,
        "Your worker account has no valid registered language. Contact Chairman."
      );
    }

    if (workerLanguage !== language) {
      return errorResponse(
        403,
        `This account is registered for ${workerLanguage}. You cannot submit ${language} recordings with it.`
      );
    }

    const text =
      typeof textValue === "string"
        ? textValue.trim()
        : "";

    if (audio.size <= 0) {
      return errorResponse(
        400,
        "Audio file is empty"
      );
    }

    if (audio.size > MAX_FILE_SIZE) {
      return errorResponse(
        400,
        "Audio file is too large"
      );
    }

    const contentType =
      (audio.type || "").toLowerCase();

    if (!contentType.includes("webm")) {
      return errorResponse(
        400,
        "Unsupported audio format. Please record using the Worker recorder."
      );
    }

    const arrayBuffer = await audio.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    // FIX 2: IMPROVED SERVER-SIDE DURATION VERIFICATION

    const actualDuration = readWebmDuration(audioBuffer);

    if (
      actualDuration === null ||
      !Number.isFinite(actualDuration)
    ) {
      return errorResponse(
        400,
        "Could not verify the audio duration. Please record again using the Worker recorder."
      );
    }

    const roundedDuration = Math.round(actualDuration);

    // PIDGIN: 60–65 SECONDS

    if (language === "pidgin") {
      if (
        actualDuration < PIDGIN_MIN_SECONDS ||
        actualDuration > PIDGIN_MAX_SECONDS
      ) {
        return errorResponse(
          400,
          `Pidgin recording must be between ${PIDGIN_MIN_SECONDS} and ${PIDGIN_MAX_SECONDS} seconds. Server measured ${actualDuration.toFixed(
            2
          )} seconds.`
        );
      }
    }

    // NIGERIAN ENGLISH: EXACTLY 60 SECONDS
    // Existing rounded-duration rule preserved.

    if (language === "nigerian_english") {
      if (
        roundedDuration !==
        NIGERIAN_ENGLISH_TARGET_SECONDS
      ) {
        return errorResponse(
          400,
          `Nigerian English recording must be EXACTLY 60 seconds. Server measured ${actualDuration.toFixed(
            2
          )} seconds (rounded: ${roundedDuration}s). Recorder auto-stops at 60s — record again.`
        );
      }
    }

    /* =====================================
       DAILY RECORDING LIMIT
    ===================================== */

    const dayStart = getLagosRecordingDayStart();

    const {
      count,
      error: countError,
    } = await supabaseAdmin
      .from("recordings")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("worker_id", worker.worker_id)
      .gte("created_at", dayStart.toISOString())
      .in(
        "language",
        language === "pidgin"
          ? ["pidgin", "main_naija_pidgin"]
          : ["nigerian_english", "nigerian-voice"]
      );

    if (countError) {
      console.error(
        "Daily recording count error:",
        countError.message
      );

      return errorResponse(
        500,
        "Could not verify today's recording limit"
      );
    }

    const dailyLimit =
      language === "pidgin"
        ? PIDGIN_DAILY_LIMIT
        : NIGERIAN_ENGLISH_DAILY_LIMIT;

    const currentCount = count || 0;

    if (currentCount >= dailyLimit) {
      return errorResponse(
        429,
        `Today's ${
          language === "pidgin"
            ? "Pidgin"
            : "Nigerian English"
        } recording limit has been reached.`
      );
    }

    /* =====================================
       UPLOAD AUDIO
    ===================================== */

    const recordingId = crypto.randomUUID();

    const safeFileName =
      `${worker.worker_id}/${recordingId}.webm`;

    const {
      error: uploadError,
    } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(
        safeFileName,
        audioBuffer,
        {
          contentType: contentType || "audio/webm",
          upsert: false,
        }
      );

    if (uploadError) {
      console.error(
        "Recording storage upload error:",
        uploadError.message
      );

      return errorResponse(
        500,
        "Could not save recording audio"
      );
    }

    const audioPath = safeFileName;

    /* =====================================
       SAVE RECORDING
    ===================================== */

    const {
      data: recording,
      error: insertError,
    } = await supabaseAdmin
      .from("recordings")
      .insert({
        id: recordingId,
        worker_id: worker.worker_id,
        text,
        duration: roundedDuration,
        status: "pending",
        is_approved: false,
        earnings: 0,
        amount: 0,
        reward: 0,
        payout_amount: 0,
        pending_earnings: 0,
        language,
        audio_path: audioPath,
        file_path: audioPath,
        file_name: `${recordingId}.webm`,
        is_paid: false,
        earnings_paid: false,
      })
      .select(
        "id,worker_id,language,duration,status,earnings,created_at"
      )
      .single();

    if (insertError) {
      console.error(
        "Recording database insert error:",
        insertError.message
      );

      await supabaseAdmin.storage
        .from(BUCKET)
        .remove([audioPath])
        .catch(() => undefined);

      return errorResponse(
        500,
        "Could not save recording information"
      );
    }

    /* =====================================
       SUCCESS
    ===================================== */

    return NextResponse.json(
      {
        success: true,
        message: "Recording submitted successfully",
        recording,
        server_duration_seconds: actualDuration,
        daily_count: currentCount + 1,
        daily_limit: dailyLimit,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error: any) {
    console.error(
      "Worker submit recording API error:",
      error?.message || error
    );

    return errorResponse(
      500,
      "Internal server error"
    );
  }
}