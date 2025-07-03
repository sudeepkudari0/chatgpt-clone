import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();

    if (!token) {
      return new NextResponse("Token is required", { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { pinSetupToken: token as string },
    });

    if (!user) {
      return new NextResponse("Invalid token.", { status: 404 });
    }

    if (user.pinSetupTokenExpiry && new Date() > user.pinSetupTokenExpiry) {
      return new NextResponse("Token has expired.", { status: 410 });
    }

    return NextResponse.json({ email: user.email });
  } catch (error) {
    console.error("[VERIFY_TOKEN_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
