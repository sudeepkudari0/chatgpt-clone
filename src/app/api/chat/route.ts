import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { Chat } from "@prisma/client";
import { SYSTEM_PROMPTS } from "@/constants/system-prompts";

const chutes = createOpenAI({
  apiKey: process.env.CHUTES_API_KEY,
  baseURL: process.env.CHUTES_API_BASE_URL || "https://api.chutes.ai/v1",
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

    // Validate Chutes AI configuration
    if (!process.env.CHUTES_API_KEY) {
      console.error("❌ CHUTES_API_KEY is not set");
      return NextResponse.json(
        { error: "CHUTES_API_KEY is not configured" },
        { status: 500 }
      );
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
      ? { web_search: chutes.tools.webSearchPreview() }
      : undefined;

    // Use Chutes AI model - adjust model name based on Chutes AI's available models
    const modelName = process.env.CHUTES_MODEL_NAME || "gpt-4o";
    console.log(`🔵 Using Chutes AI model: ${modelName}`);
    console.log(
      `🔵 Chutes API Base URL: ${process.env.CHUTES_API_BASE_URL || "https://api.chutes.ai/v1"}`
    );
    console.log(`🔵 API Key present: ${!!process.env.CHUTES_API_KEY}`);
    console.log(
      `🔵 API Key prefix: ${process.env.CHUTES_API_KEY?.substring(0, 10)}...`
    );

    // Test the API connection first
    try {
      console.log("🔵 Testing Chutes AI API connection...");
      // Make a simple test call to verify the API is accessible
      const testUrl = `${process.env.CHUTES_API_BASE_URL || "https://api.chutes.ai/v1"}/models`;
      const testResponse = await fetch(testUrl, {
        headers: {
          Authorization: `Bearer ${process.env.CHUTES_API_KEY}`,
        },
      });
      console.log(`🔵 Test API call status: ${testResponse.status}`);
      if (!testResponse.ok) {
        const testError = await testResponse.text();
        console.error("❌ Test API call failed:", testError);
      }
    } catch (testError) {
      console.error("❌ Test API call error:", testError);
    }

    const model = isWebSearchEnabled
      ? chutes.responses(modelName)
      : chutes(modelName);

    let chat: Chat | null = null;
    if (userId) {
      chat = await handleChatPersistence(
        userId,
        clientChatId,
        userMessageContent,
        imageUrl
      );
    }

    console.log("🔵 Starting streamText with Chutes AI...");
    let result;
    let streamErrorOccurred = false;
    let streamErrorMessage = "";

    try {
      result = await streamText({
        model,
        messages: allMessages,
        tools: toolConfig ? { web_search: toolConfig.web_search } : undefined,
        maxSteps: isWebSearchEnabled ? 2 : 1,
        onError: (error) => {
          console.error("❌ Stream error callback triggered:", error);
          streamErrorOccurred = true;
          streamErrorMessage =
            error instanceof Error ? error.message : String(error);
        },
        onFinish: async ({ text, finishReason, usage, response }) => {
          console.log("✅ Stream finished, text length:", text?.length || 0);
          console.log("🔵 Finish reason:", finishReason);
          console.log("🔵 Usage:", usage);

          if (finishReason === "error" || finishReason === "other") {
            console.error(
              "❌ Stream finished with error reason:",
              finishReason
            );
            streamErrorOccurred = true;
          }

          if (userId && chat?.id && text) {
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
      console.log("✅ streamText completed successfully");

      // Check if we got an error during streaming
      if (streamErrorOccurred) {
        throw new Error(
          `Stream error: ${streamErrorMessage || "An error occurred during streaming"}`
        );
      }
    } catch (streamError) {
      console.error("❌ Error in streamText:", streamError);
      console.error(
        "❌ Stream error details:",
        streamError instanceof Error ? streamError.stack : streamError
      );

      // Try to get more details about the error
      if (streamError instanceof Error) {
        const errorMessage = streamError.message;
        console.error("❌ Error message:", errorMessage);

        // Check if it's an API error
        if (
          errorMessage.includes("401") ||
          errorMessage.includes("Unauthorized")
        ) {
          return NextResponse.json(
            { error: "Invalid API key or unauthorized" },
            { status: 401 }
          );
        }
        if (
          errorMessage.includes("404") ||
          errorMessage.includes("Not Found")
        ) {
          return NextResponse.json(
            { error: "API endpoint not found. Check CHUTES_API_BASE_URL" },
            { status: 404 }
          );
        }
        if (errorMessage.includes("model") || errorMessage.includes("Model")) {
          return NextResponse.json(
            { error: `Model not found or unavailable: ${modelName}` },
            { status: 400 }
          );
        }
      }

      return NextResponse.json(
        {
          error: "Failed to generate response",
          message:
            streamError instanceof Error
              ? streamError.message
              : "Unknown error",
        },
        { status: 500 }
      );
    }

    console.log("🔵 Converting result to data stream response...");
    let initialResponse;
    try {
      initialResponse = result.toDataStreamResponse();
      console.log("✅ Data stream response created");
      console.log(
        "🔵 Response headers:",
        Object.fromEntries(initialResponse.headers.entries())
      );
    } catch (responseError) {
      console.error("❌ Error creating data stream response:", responseError);
      throw responseError;
    }

    if (!initialResponse.body) {
      console.error("❌ Response body is missing");
      return new NextResponse("Response body is missing.", { status: 500 });
    }

    console.log("✅ Response body created, setting up throttling...");
    const CHUNK_DELAY_MS = 50;

    // Create a pass-through stream that logs chunks and detects errors
    const debugStream = new TransformStream({
      transform(chunk, controller) {
        const text = new TextDecoder().decode(chunk);

        // Check for error chunks (format: 3:"error message")
        if (text.startsWith('3:"') || text.includes('"An error occurred"')) {
          console.error("❌ Error detected in stream chunk:", text);
          // Try to extract the error message
          const errorMatch = text.match(/3:"([^"]+)"/);
          if (errorMatch) {
            console.error("❌ Extracted error message:", errorMatch[1]);
          }
        }

        // Log first few chunks for debugging
        if (text.length > 0 && text.length < 500) {
          console.log("🔵 Stream chunk preview:", text.substring(0, 200));
        }
        controller.enqueue(chunk);
      },
    });

    const throttlingStream = createChunkThrottlingStream(CHUNK_DELAY_MS);

    const throttledBody = initialResponse.body
      .pipeThrough(debugStream)
      .pipeThrough(throttlingStream);

    const finalResponse = new NextResponse(throttledBody, {
      headers: initialResponse.headers,
    });

    if (chat) {
      finalResponse.headers.set("X-Chat-ID", chat.id);
    }

    console.log("✅ Returning final response");
    return finalResponse;
  } catch (error) {
    console.error("❌ Error in POST handler:", error);
    console.error(
      "❌ Error details:",
      error instanceof Error ? error.stack : error
    );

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
