import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import crypto from "crypto";
import { sendPinSetupEmail } from "@/lib/mail";
import { sendPinSetupNotification } from "@/actions/whatsapp";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (session?.user.role !== "ADMIN") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { name, email, whatsappNumber } = await req.json();

    if (!name || !email) {
      return new NextResponse("Name and email are required", { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return new NextResponse("User with this email already exists", {
        status: 409,
      });
    }

    const pinSetupToken = crypto.randomBytes(32).toString("hex");

    const pinSetupTokenExpiry = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        whatsappNumber,
        role: "USER",
        pinSetupToken,
        pinSetupTokenExpiry,
      },
    });

    const setupLink = `${process.env.NEXT_PUBLIC_BASE_URL}/setup?token=${pinSetupToken}`;

    await sendPinSetupEmail(email, name, setupLink);
    await sendPinSetupNotification(whatsappNumber, name, setupLink);
    return NextResponse.json(
      { message: "Invitation sent successfully.", user },
      { status: 201 }
    );
  } catch (error) {
    console.error("[CREATE_USER_INVITE_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
