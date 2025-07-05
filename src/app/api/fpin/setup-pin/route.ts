import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { email, newPin } = await req.json();
    if (!email || !newPin) {
      return new NextResponse("Email and new PIN are required", {
        status: 400,
      });
    }
    if (
      typeof newPin !== "string" ||
      newPin.length !== 4 ||
      !/^\d{4}$/.test(newPin)
    ) {
      return new NextResponse("PIN must be a 4-digit number.", { status: 400 });
    }

    const hashedPin = await bcrypt.hash(newPin, 10);

    await prisma.user.update({
      where: { email },
      data: { pin: hashedPin },
    });

    return NextResponse.json({
      message: "Your PIN has been reset successfully.",
    });
  } catch (error) {
    console.error("[RESET_PIN_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
