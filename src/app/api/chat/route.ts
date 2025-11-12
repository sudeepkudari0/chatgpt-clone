import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { Chat } from "@prisma/client";
import { SYSTEM_PROMPTS } from "@/constants/system-prompts";

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const baseSystemPrompt = SYSTEM_PROMPTS.DEFAULT;

const RATE_LIMIT_CONFIG = {
  maxRequests: 5,
  windowMs: 24 * 60 * 60 * 1000,
  errorMessage: "Rate limit exceeded. Please log in to continue.",
} as const;

function createChunkThrottlingStream(delayMs: number) {
  return new TransformStream({
    async transform(chunk, controller) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      controller.enqueue(chunk);
    },
  });
}

const IMAGE_MIME_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
} as const;

async function handleRateLimit(req: NextRequest): Promise<NextResponse | null> {
  const ip =
    req.headers.get("x-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown";

  if (ip === "unknown") {
    return new NextResponse("Could not identify user.", { status: 400 });
  }

  if (ip === "::1") {
    return null;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + RATE_LIMIT_CONFIG.windowMs);

  try {
    const rateLimitRecord = await prisma.rateLimit.findUnique({
      where: { identifier: ip },
    });

    if (!rateLimitRecord) {
      await prisma.rateLimit.create({
        data: {
          identifier: ip,
          count: 1,
          expiresAt,
        },
      });
      return null;
    }

    if (rateLimitRecord.expiresAt < now) {
      await prisma.rateLimit.update({
        where: { identifier: ip },
        data: {
          count: 1,
          expiresAt,
        },
      });
      return null;
    }

    if (rateLimitRecord.count >= RATE_LIMIT_CONFIG.maxRequests) {
      const remainingTime = Math.ceil(
        (rateLimitRecord.expiresAt.getTime() - now.getTime()) / 1000 / 60
      );
      return new NextResponse(
        JSON.stringify({
          error: RATE_LIMIT_CONFIG.errorMessage,
          remainingTime: `${remainingTime} minutes`,
          retryAfter: rateLimitRecord.expiresAt.toISOString(),
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": Math.ceil(remainingTime * 60).toString(),
          },
        }
      );
    }

    await prisma.rateLimit.update({
      where: { identifier: ip },
      data: { count: { increment: 1 } },
    });

    return null;
  } catch (error) {
    console.error("❌ Rate limiting error:", error);

    return null;
  }
}

function getMimeTypeFromUrl(url: string): string {
  const extension = url
    .split(".")
    .pop()
    ?.toLowerCase() as keyof typeof IMAGE_MIME_TYPES;
  return IMAGE_MIME_TYPES[extension] || IMAGE_MIME_TYPES.jpeg;
}

async function imageUrlToBase64DataUrl(imageUrl: string): Promise<string> {
  try {
    const response = await fetch(imageUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ChatBot/1.0)",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch image: ${response.status} ${response.statusText}`
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    const mimeType = getMimeTypeFromUrl(imageUrl);
    const base64String = Buffer.from(uint8Array).toString("base64");

    return `data:${mimeType};base64,${base64String}`;
  } catch (error) {
    console.error("❌ Error converting image URL to base64:", error);
    throw new Error(
      `Image processing failed: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

async function processImageContent(
  messages: any[],
  imageUrl: string
): Promise<void> {
  if (!imageUrl || !messages.length) return;

  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== "user") return;

  try {
    const base64DataUrl = await imageUrlToBase64DataUrl(imageUrl);
    lastMessage.content = [
      { type: "text", text: lastMessage.content },
      { type: "image", image: base64DataUrl },
    ];
  } catch (error) {
    console.error(
      "❌ Failed to convert image URL to base64, using original URL:",
      error
    );

    lastMessage.content = [
      { type: "text", text: lastMessage.content },
      { type: "image", image: imageUrl },
    ];
  }
}

function processMessages(messages: any[]): any[] {
  return messages.map((msg: any) => {
    if (msg.role === "tool") {
      return {
        role: "tool",
        content:
          typeof msg.content === "string"
            ? JSON.parse(msg.content)
            : msg.content,
      };
    }
    return {
      role: msg.role,
      content: msg.content,
    };
  });
}

function extractUserMessageContent(messages: any[]): string {
  const lastMessage = messages.at(-1);
  let userMessageContent = lastMessage?.content;

  if (Array.isArray(userMessageContent)) {
    const textContent = userMessageContent.find((item) => item.type === "text");
    userMessageContent = textContent?.text || "";
  }

  return userMessageContent || "";
}

async function handleChatPersistence(
  userId: string,
  clientChatId: string | undefined,
  userMessageContent: string,
  imageUrl?: string
): Promise<Chat> {
  const chat = clientChatId
    ? await prisma.chat.upsert({
        where: { id: clientChatId },
        update: {},
        create: { id: clientChatId, userId },
      })
    : await prisma.chat.create({ data: { userId } });

  await prisma.message.create({
    data: {
      chatId: chat.id,
      role: "user",
      content: userMessageContent,
      imageUrl: imageUrl || null,
    },
  });

  return chat;
}

export async function POST(req: NextRequest) {
  try {
    const {
      messages,
      chatId: clientChatId,
      imageUrl,
      isWebSearchEnabled,
    } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new NextResponse("Invalid or empty messages array", {
        status: 400,
      });
    }

    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      const rateLimitResponse = await handleRateLimit(req);
      if (rateLimitResponse) {
        return rateLimitResponse;
      }
    }

    const coreMessages = processMessages(messages);

    if (imageUrl) {
      await processImageContent(coreMessages, imageUrl);
    }

    let systemPrompt = baseSystemPrompt;
    if (isWebSearchEnabled) {
      systemPrompt +=
        "\n\n- Web search is enabled. Use the 'web_search' tool to fetch real-time info.";
    }

    const allMessages = [
      { role: "system", content: systemPrompt },
      ...coreMessages,
    ];

    const userMessageContent = extractUserMessageContent(messages);

    const toolConfig = isWebSearchEnabled
      ? { web_search: openai.tools.webSearchPreview() }
      : undefined;

    const model = isWebSearchEnabled
      ? openai.responses("gpt-4o")
      : openai("gpt-4o");

    let chat: Chat | null = null;
    if (userId) {
      chat = await handleChatPersistence(
        userId,
        clientChatId,
        userMessageContent,
        imageUrl
      );
    }

    const result = await streamText({
      model,
      messages: allMessages,
      tools: toolConfig ? { web_search: toolConfig.web_search } : undefined,
      maxSteps: isWebSearchEnabled ? 2 : 1,
      onFinish: async ({ text }) => {
        if (userId && chat?.id) {
          try {
            console.log("Saving assistant message");
            await prisma.message.create({
              data: {
                chatId: chat.id,
                role: "assistant",
                content: text,
                imageUrl: imageUrl || null,
              },
            });
            console.log("Assistant message saved");
          } catch (error) {
            console.error("❌ Error saving assistant message:", error);
          }
        }
      },
    });

    const initialResponse = result.toDataStreamResponse();

    if (!initialResponse.body) {
      return new NextResponse("Response body is missing.", { status: 500 });
    }

    const CHUNK_DELAY_MS = 50;

    const throttlingStream = createChunkThrottlingStream(CHUNK_DELAY_MS);

    const throttledBody = initialResponse.body.pipeThrough(throttlingStream);

    const finalResponse = new NextResponse(throttledBody, {
      headers: initialResponse.headers,
    });

    if (chat) {
      finalResponse.headers.set("X-Chat-ID", chat.id);
    }

    return finalResponse;
  } catch (error) {
    console.error("❌ Error in POST handler:", error);

    const errorMessage =
      error instanceof Error ? error.message : "An unexpected error occurred";
    return NextResponse.json(
      {
        error: "Internal server error",
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
