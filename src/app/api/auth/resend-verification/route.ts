import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail, buildVerificationEmail } from "@/lib/brevo";
import { z } from "zod";
import { randomUUID } from "crypto";

const resendSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = resendSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const origin = new URL(request.url).origin;

    // Find the user by email
    const { data: users, error: listError } = await getSupabaseAdmin().auth.admin
      .listUsers({
        filters: { email: email },
        perPage: 1,
      });

    if (listError || !users?.users?.length) {
      // Don't reveal whether the email exists
      return NextResponse.json(
        { message: "If an account exists, a verification email has been sent." },
        { status: 200 }
      );
    }

    const user = users.users[0];

    // Already verified
    if (user.user_metadata?.is_verified) {
      return NextResponse.json(
        { message: "This email is already verified. Please log in." },
        { status: 200 }
      );
    }

    // Delete any existing tokens for this user
    await getSupabaseAdmin()
      .from("verification_tokens")
      .delete()
      .eq("user_id", user.id);

    // Generate new token
    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await getSupabaseAdmin().from("verification_tokens").insert({
      user_id: user.id,
      token,
      expires_at: expiresAt,
    });

    const verificationLink = `${origin}/api/verify?token=${token}`;

    await sendEmail({
      to: email,
      subject: "Verify your email - BidBuilder AI",
      htmlContent: buildVerificationEmail(email, verificationLink),
    });

    return NextResponse.json(
      { message: "Verification email sent. Please check your inbox." },
      { status: 200 }
    );
  } catch (err) {
    console.error("Resend verification error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
