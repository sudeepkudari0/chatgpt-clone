import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { token, pin } = await req.json();

    if (!token || !pin) {
      return new NextResponse("Token and PIN are required", { status: 400 });
    }

    if (typeof pin !== "string" || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return new NextResponse("PIN must be a 4-digit number.", { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { pinSetupToken: token },
    });

    if (
      !user ||
      !user.pinSetupTokenExpiry ||
      new Date() > user.pinSetupTokenExpiry
    ) {
      return new NextResponse("Token is invalid or has expired.", {
        status: 400,
      });
    }

    const hashedPin = await bcrypt.hash(pin, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        pin: hashedPin,
        emailVerified: new Date(),
        pinSetupToken: null,
        pinSetupTokenExpiry: null,
      },
    });

    return NextResponse.json({ message: "PIN has been set successfully." });
  } catch (error) {
    console.error("[SET_PIN_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
