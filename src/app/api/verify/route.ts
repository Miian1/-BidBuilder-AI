import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return NextResponse.redirect(
        new URL("/login?error=missing_token", request.url)
      );
    }

    const origin = new URL(request.url).origin;

    // 1. Check if the token exists in the DB
    const { data: tokenRow, error: tokenError } = await getSupabaseAdmin()
      .from("verification_tokens")
      .select("*")
      .eq("token", token)
      .single();

    if (tokenError || !tokenRow) {
      return NextResponse.redirect(
        new URL("/login?error=invalid_token", request.url)
      );
    }

    // 2. Check if the token is still valid (not expired)
    if (new Date(tokenRow.expires_at) < new Date()) {
      await getSupabaseAdmin()
        .from("verification_tokens")
        .delete()
        .eq("id", tokenRow.id);
      return NextResponse.redirect(
        new URL("/login?error=token_expired", request.url)
      );
    }

    const userId = tokenRow.user_id;

    // 3. Look up user email BEFORE generating magic link
    const { data: userLookup, error: userLookupError } =
      await getSupabaseAdmin().auth.admin.getUserById(userId);

    const userEmail = userLookup?.user?.email;
    if (!userEmail) {
      console.error("[verify] Could not find user email for id:", userId);
      return NextResponse.redirect(
        new URL("/login?error=verification_failed", request.url)
      );
    }

    // 4. Mark user as verified
    await getSupabaseAdmin().auth.admin.updateUserById(userId, {
      user_metadata: { is_verified: true },
    });

    // 5. Delete the used token
    await getSupabaseAdmin()
      .from("verification_tokens")
      .delete()
      .eq("id", tokenRow.id);

    // 6. Generate a one-time magic link to auto-login the user
    const { data: linkData, error: linkError } =
      await getSupabaseAdmin().auth.admin.generateLink({
        type: "magiclink",
        email: userEmail,
        options: {
          redirectTo: `${origin}/auth/callback`,
        },
      });

    let actionLink: string | null = null;
    if (!linkError && linkData) {
      actionLink =
        (linkData as unknown as { action_link?: string }).action_link ?? null;
    }

    if (actionLink) {
      return NextResponse.redirect(actionLink);
    }

    // Fallback: redirect to login with a success message
    return NextResponse.redirect(
      new URL("/login?verified=true", request.url)
    );
  } catch (err) {
    console.error("[verify] Verification error:", err);
    return NextResponse.redirect(
      new URL("/login?error=verification_failed", request.url)
    );
  }
}
