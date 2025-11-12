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

    const adminEmail = "admin@gmail.com";
    const adminPassword = "admin123";

    if (!adminEmail || !adminPassword) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD must be set in your .env file."
      );
    }

    if (adminPassword.length < 6) {
      throw new Error("ADMIN_PASSWORD must be at least 6 characters long.");
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await prisma.user.create({
      data: {
        email: adminEmail,
        name: "Admin",
        password: hashedPassword,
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
