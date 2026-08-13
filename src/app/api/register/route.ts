import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail, buildVerificationEmail } from "@/lib/brevo";
import { z } from "zod";
import { randomUUID } from "crypto";

const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number"
    ),
  companyName: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { email, password, companyName } = parsed.data;
    const origin = new URL(request.url).origin;

    // Create the user in Supabase Auth (auto-confirmed so we handle verification ourselves)
    const { data: userData, error: userError } =
      await getSupabaseAdmin().auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          is_verified: false,
          company_name: companyName || null,
        },
      });

    if (userError) {
      // If user already exists, return a helpful message
      if (userError.message.includes("already registered")) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: userError.message },
        { status: 400 }
      );
    }

    const userId = userData.user.id;

    // Generate verification token (15-minute expiry)
    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { error: tokenError } = await getSupabaseAdmin()
      .from("verification_tokens")
      .insert({
        user_id: userId,
        token,
        expires_at: expiresAt,
      });

    if (tokenError) {
      // Log the FULL Supabase error for debugging
      console.error("[register] Token insert failed:", JSON.stringify(tokenError, null, 2));
      console.error("[register] Supabase URL set:", !!process.env.NEXT_PUBLIC_SUPABASE_URL);
      console.error("[register] Service role key set:", !!process.env.SUPABASE_SERVICE_ROLE_KEY);
      // Clean up the created user if token insertion fails
      await getSupabaseAdmin().auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "Failed to create verification token. Please try again.", detail: tokenError.message, code: tokenError.code },
        { status: 500 }
      );
    }

    // Send verification email via Brevo
    const verificationLink = `${origin}/api/verify?token=${token}`;

    await sendEmail({
      to: email,
      subject: "Verify your email - BidBuilder AI",
      htmlContent: buildVerificationEmail(email, verificationLink),
    });

    return NextResponse.json(
      {
        message:
          "Account created. Please check your email to verify your account.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[register] Unhandled error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again.", detail: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
