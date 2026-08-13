import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail, buildPasswordResetEmail } from "@/lib/brevo";
import { z } from "zod";

const resetSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const origin = new URL(request.url).origin;

    // Generate a password reset magic link via Supabase
    const { data, error } = await getSupabaseAdmin().auth.admin.generateLink({
      type: "recovery",
      email,
      options: {
        redirectTo: `${origin}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      // Don't reveal whether the email exists
      return NextResponse.json(
        { message: "If an account exists, a reset link has been sent." },
        { status: 200 }
      );
    }

    // Send the reset email via Brevo
    const resetLink =
      data.properties?.action_link ??
      (data as unknown as { action_link?: string }).action_link;

    if (resetLink) {
      await sendEmail({
        to: email,
        subject: "Reset your password - BidBuilder AI",
        htmlContent: buildPasswordResetEmail(resetLink),
      });
    }

    // Always return success to avoid email enumeration
    return NextResponse.json(
      { message: "If an account exists, a reset link has been sent." },
      { status: 200 }
    );
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
