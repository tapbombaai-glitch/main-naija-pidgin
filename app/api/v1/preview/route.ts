import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL;

const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

const MODEL_ID =
  process.env.ELEVENLABS_MODEL_ID ||
  "eleven_multilingual_v2";

const REQUEST_TIMEOUT = 90000;

// Keep preview short and fixed.
// Customers cannot submit their own long text here.
const PREVIEW_TEXT =
  "My people, welcome to Main Naija Pidgin. How una dey today?";

const ALLOWED_MODELS = [
  "eleven_multilingual_v2",
  "eleven_v3",
  "eleven_v4",
];

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  throw new Error("Missing Supabase environment variables.");
}

if (!ELEVENLABS_API_KEY) {
  throw new Error("Missing ELEVENLABS_API_KEY.");
}

if (!ALLOWED_MODELS.includes(MODEL_ID)) {
  throw new Error("Unsupported ElevenLabs model.");
}

const supabaseAdmin = createClient(
  SUPABASE_URL,
  SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

type VoiceConfig = {
  name: string;
  publicId: string;
  elevenlabsVoiceId: string;
};

function getHeaders() {
  return {
    "Cache-Control": "private, no-store, max-age=0",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function jsonResponse(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: getHeaders(),
  });
}

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function resolveVoice(
  requestedVoice: string
): Promise<VoiceConfig | null> {
  const { data: marketplaceVoices, error } =
    await supabaseAdmin
      .from("mn_voices")
      .select("voice_id, name, enabled")
      .limit(100);

  if (error) {
    console.error(
      "Preview marketplace voice lookup failed:",
      error
    );

    throw new Error(
      "Voice marketplace is temporarily unavailable."
    );
  }

  const voices = marketplaceVoices || [];

  const marketplaceVoice = voices.find((voice: any) => {
    if (voice.enabled !== true) return false;

    const slug = toSlug(
      String(voice.name || voice.voice_id || "")
    );

    const storedId = String(
      voice.voice_id || ""
    ).toLowerCase();

    const name = String(
      voice.name || ""
    ).toLowerCase();

    return (
      slug === toSlug(requestedVoice) ||
      storedId === requestedVoice ||
      name === requestedVoice
    );
  });

  if (!marketplaceVoice) {
    return null;
  }

  const voiceName = String(
    marketplaceVoice.name ||
      marketplaceVoice.voice_id
  );

  const { data: chairmanVoice, error: providerError } =
    await supabaseAdmin
      .from("chairman_voices")
      .select(
        "name, elevenlabs_voice_id, is_published, is_active"
      )
      .eq("name", voiceName)
      .eq("is_published", true)
      .eq("is_active", true)
      .maybeSingle();

  if (providerError) {
    console.error(
      "Preview provider voice lookup failed:",
      providerError
    );

    throw new Error(
      "Unable to verify the selected voice."
    );
  }

  const providerId = String(
    chairmanVoice?.elevenlabs_voice_id || ""
  ).trim();

  if (!chairmanVoice || !providerId) {
    return null;
  }

  return {
    name: voiceName,
    publicId: toSlug(
      String(
        marketplaceVoice.voice_id || voiceName
      )
    ),
    elevenlabsVoiceId: providerId,
  };
}

export async function POST(req: NextRequest) {
  try {
    // 1. REQUIRE A LOGGED-IN CUSTOMER

    const authorization =
      req.headers.get("authorization") || "";

    const accessToken =
      authorization.startsWith("Bearer ")
        ? authorization.slice(7).trim()
        : "";

    if (!accessToken) {
      return jsonResponse(
        {
          success: false,
          error:
            "Please log in before previewing a voice.",
        },
        401
      );
    }

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(
      accessToken
    );

    if (userError || !user) {
      return jsonResponse(
        {
          success: false,
          error:
            "Your login session has expired. Please log in again.",
        },
        401
      );
    }

    // 2. READ SELECTED VOICE

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        {
          success: false,
          error: "Invalid JSON request body.",
        },
        400
      );
    }

    const requestBody =
      body && typeof body === "object"
        ? (body as Record<string, unknown>)
        : {};

    const requestedVoice =
      typeof requestBody.voice === "string"
        ? requestBody.voice.trim().toLowerCase()
        : "";

    if (!requestedVoice) {
      return jsonResponse(
        {
          success: false,
          error: "Please select a voice.",
        },
        400
      );
    }

    // 3. RESOLVE ONLY A PUBLISHED MARKETPLACE VOICE

    let voiceConfig: VoiceConfig | null;

    try {
      voiceConfig =
        await resolveVoice(requestedVoice);
    } catch (error) {
      console.error(
        "Preview voice resolution error:",
        error
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Unable to verify the selected voice.",
        },
        503
      );
    }

    if (!voiceConfig) {
      return jsonResponse(
        {
          success: false,
          error:
            "This voice is unavailable or has no verified published ElevenLabs voice ID.",
        },
        400
      );
    }

    // 4. MODEL SETTINGS

    let voiceSettings: Record<string, unknown>;

    if (MODEL_ID === "eleven_v4") {
      voiceSettings = {
        stability: 0.45,
        similarity_boost: 0.85,
      };
    } else {
      voiceSettings = {
        stability: 0.45,
        similarity_boost: 0.85,
        style: 0,
        use_speaker_boost: true,
        speed: 1.0,
      };
    }

    // 5. GENERATE FREE PREVIEW

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT
    );

    let elevenLabsResponse: Response;

    try {
      elevenLabsResponse = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
          voiceConfig.elevenlabsVoiceId
        )}?output_format=mp3_44100_128`,
        {
          method: "POST",

          headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            Accept: "audio/mpeg",
          },

          body: JSON.stringify({
            text: PREVIEW_TEXT,
            model_id: MODEL_ID,
            voice_settings: voiceSettings,
          }),

          cache: "no-store",
          signal: controller.signal,
        }
      );
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        return jsonResponse(
          {
            success: false,
            error:
              "Voice preview timed out. Please try again.",
          },
          504
        );
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }

    // 6. HANDLE ELEVENLABS ERRORS

    if (!elevenLabsResponse.ok) {
      const providerStatus =
        elevenLabsResponse.status;

      const providerMessage =
        await elevenLabsResponse.text();

      console.error(
        "ElevenLabs preview failed:",
        JSON.stringify({
          status: providerStatus,
          marketplace_voice:
            voiceConfig.publicId,
          voice_name: voiceConfig.name,
          provider_voice_id:
            voiceConfig.elevenlabsVoiceId,
          details:
            providerMessage.slice(0, 500),
        })
      );

      let friendlyError =
        "Voice preview could not be generated.";

      if (providerStatus === 401) {
        friendlyError =
          "ElevenLabs API key is invalid.";
      } else if (providerStatus === 404) {
        friendlyError =
          `ElevenLabs cannot find the configured voice "${voiceConfig.name}".`;
      } else if (providerStatus === 429) {
        friendlyError =
          "ElevenLabs rate limit reached. Try again shortly.";
      } else if (providerStatus === 402) {
        friendlyError =
          "Your ElevenLabs account requires additional credits or plan access.";
      } else if (providerStatus === 422) {
        friendlyError =
          "ElevenLabs rejected the preview voice or model configuration.";
      }

      return jsonResponse(
        {
          success: false,
          error: friendlyError,
        },
        providerStatus === 429 ? 429 : 502
      );
    }

    // 7. READ AUDIO

    const audioBuffer =
      await elevenLabsResponse.arrayBuffer();

    if (audioBuffer.byteLength === 0) {
      return jsonResponse(
        {
          success: false,
          error:
            "ElevenLabs returned empty preview audio.",
        },
        502
      );
    }

    // IMPORTANT:
    // NO atomic_credit_deduct() HERE.
    // Preview is free.

    const base64Audio = Buffer.from(
      audioBuffer
    ).toString("base64");

    return jsonResponse({
      success: true,

      message:
        "Free Main Naija Pidgin voice preview generated.",

      voice: {
        id: voiceConfig.publicId,
        name: voiceConfig.name,
      },

      model: MODEL_ID,

      preview: true,

      audio_base64: base64Audio,

      audio_mime: "audio/mpeg",
    });
  } catch (error) {
    console.error(
      "Main Naija Pidgin preview error:",
      error
    );

    return jsonResponse(
      {
        success: false,
        error:
          "Voice preview failed due to an internal server error.",
      },
      500
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getHeaders(),
  });
}