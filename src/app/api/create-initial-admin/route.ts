import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST() {
  try {
    const existingAdmin = await prisma.user.findFirst({
      where: {
        role: "ADMIN",
      },
    });

    if (existingAdmin) {
      return new NextResponse("Admin account already exists.", { status: 409 });
    }

    const adminEmail = "admin@thinkroman.com";
    const adminPin = "1234";

    if (!adminEmail || !adminPin) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_INITIAL_PIN must be set in your .env file."
      );
    }

    if (adminPin.length !== 4 || !/^\d{4}$/.test(adminPin)) {
      throw new Error("ADMIN_INITIAL_PIN must be a 4-digit number.");
    }

    const hashedPin = await bcrypt.hash(adminPin, 10);

    await prisma.user.create({
      data: {
        email: adminEmail,
        name: "Dr. Ashwani Dhar",
        pin: hashedPin,
        role: "ADMIN",
        emailVerified: new Date(),
      },
    });

    return NextResponse.json(
      { message: `Admin account for ${adminEmail} created successfully.` },
      { status: 201 }
    );
  } catch (error) {
    console.error("[INITIAL_ADMIN_SETUP_ERROR]", error);
    return new NextResponse(
      "Internal Server Error: " + (error as Error).message,
      { status: 500 }
    );
  }
}
