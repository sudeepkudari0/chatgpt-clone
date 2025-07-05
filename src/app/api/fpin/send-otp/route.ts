import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import crypto from "crypto";
import { sendPinResetOtpEmail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) {
      return new NextResponse("Email is required", { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        { message: "No account found with this email." },
        { status: 404 }
      );
    }

    const otp = crypto.randomInt(1000, 10000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otp.upsert({
      where: { email },
      update: { otp, expiresAt },
      create: { email, otp, expiresAt },
    });

    await sendPinResetOtpEmail(email, otp);

    return NextResponse.json(
      {
        message: "An OTP has been sent to your email.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[SEND_OTP_ERROR]", error);

    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
