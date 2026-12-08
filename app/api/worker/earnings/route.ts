import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Login required." },
        { status: 401 }
      );
    }

    const token = authorization.slice(7);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const authClient = createClient(url, anonKey);
    const admin = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid login session." },
        { status: 401 }
      );
    }

    // FIX 1: Added language - dashboard needs this to lock language
    const { data: worker, error: workerError } = await admin
      .from("workers")
      .select("worker_id, language")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (workerError || !worker) {
      return NextResponse.json(
        { error: "Worker account not found." },
        { status: 404 }
      );
    }

    const { data: recordings, error } = await admin
      .from("recordings")
      .select("earnings, status, is_approved, is_paid")
      .eq("worker_id", worker.worker_id)
      .eq("is_approved", true);

    if (error) throw error;

    const approved = recordings || [];

    // Lifetime = paid + unpaid approved - never resets
    const lifetime = approved.reduce(
      (sum, row) => sum + Number(row.earnings || 0),
      0
    );

    // Unpaid = approved AND is_paid != true - drops after Chairman marks paid, Lifetime stays
    const unpaid = approved.reduce(
      (sum, row) =>
        sum +
        (
          row.is_paid === true
            ? 0
            : Number(row.earnings || 0)
        ),
      0
    );

    return NextResponse.json(
      {
        success: true,
        worker_id: worker.worker_id,
        language: worker.language, // FIX 2: Return language to dashboard
        total: lifetime,
        unpaid,
        approved: approved.length,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error: any) {
    console.error("Worker earnings error:", error);

    return NextResponse.json(
      { error: error.message || "Could not load earnings." },
      { status: 500 }
    );
  }
}