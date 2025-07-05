import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();
    if (!email || !otp) {
      return new NextResponse("Email and OTP are required", { status: 400 });
    }

    const otpRecord = await prisma.otp.findUnique({ where: { otp } });

    if (!otpRecord || otpRecord.email !== email) {
      return new NextResponse("Invalid OTP.", { status: 400 });
    }
    if (new Date() > otpRecord.expiresAt) {
      await prisma.otp.delete({ where: { id: otpRecord.id } });
      return new NextResponse("OTP has expired.", { status: 410 });
    }

    await prisma.otp.delete({ where: { id: otpRecord.id } });

    return NextResponse.json({ message: "OTP verified successfully." });
  } catch (error) {
    console.error("[VERIFY_OTP_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
