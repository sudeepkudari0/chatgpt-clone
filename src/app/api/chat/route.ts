import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
  Content,
  Part,
} from "@google/generative-ai";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { Chat } from "@prisma/client";
import { SYSTEM_PROMPTS } from "@/constants/system-prompts";

const baseSystemPrompt = SYSTEM_PROMPTS.DEFAULT;

const RATE_LIMIT_CONFIG = {
  maxRequests: 5,
  windowMs: 24 * 60 * 60 * 1000,
  errorMessage: "Rate limit exceeded. Please log in to continue.",
} as const;

const IMAGE_MIME_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
} as const;

const FILE_MIME_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  csv: "text/csv",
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

function isYouTubeUrl(url: string): boolean {
  const youtubeRegex =
    /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;
  return youtubeRegex.test(url);
}

function isImageUrl(url: string): boolean {
  const imageExtensions = ["jpg", "jpeg", "png", "gif", "webp"];
  const extension = url.split(".").pop()?.toLowerCase();
  return imageExtensions.includes(extension || "");
}

function isFileUrl(url: string): boolean {
  const fileExtensions = ["pdf", "doc", "docx", "txt", "csv"];
  const extension = url.split(".").pop()?.toLowerCase();
  return fileExtensions.includes(extension || "");
}

async function imageUrlToBase64(
  imageUrl: string
): Promise<{ data: string; mimeType: string }> {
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

    return { data: base64String, mimeType };
  } catch (error) {
    console.error("❌ Error converting image URL to base64:", error);
    throw new Error(
      `Image processing failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

async function fileUrlToBase64(
  fileUrl: string
): Promise<{ data: string; mimeType: string }> {
  try {
    const response = await fetch(fileUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ChatBot/1.0)",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch file: ${response.status} ${response.statusText}`
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    const extension = fileUrl
      .split(".")
      .pop()
      ?.toLowerCase() as keyof typeof FILE_MIME_TYPES;
    const mimeType = FILE_MIME_TYPES[extension] || "application/octet-stream";
    const base64String = Buffer.from(uint8Array).toString("base64");

    return {
      data: base64String,
      mimeType,
    };
  } catch (error) {
    console.error("❌ Error converting file URL to base64:", error);
    throw new Error(
      `File processing failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

async function convertToGoogleFormat(
  messages: any[],
  imageUrl?: string
): Promise<Content[]> {
  const googleMessages: Content[] = [];

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const role = msg.role === "assistant" ? "model" : "user";
    const parts: Part[] = [];

    if (typeof msg.content === "string") {
      parts.push({ text: msg.content });
    } else if (Array.isArray(msg.content)) {
      for (const item of msg.content) {
        if (item.type === "text") {
          parts.push({ text: item.text });
        } else if (item.type === "image") {
          if (item.image.startsWith("data:")) {
            const [header, base64Data] = item.image.split(",");
            const mimeType = header.match(/:(.*?);/)?.[1] || "image/jpeg";
            parts.push({
              inlineData: {
                mimeType,
                data: base64Data,
              },
            });
          }
        }
      }
    }

    if (i === messages.length - 1 && role === "user" && imageUrl) {
      try {
        if (isImageUrl(imageUrl)) {
          const { data, mimeType } = await imageUrlToBase64(imageUrl);
          parts.push({
            inlineData: {
              mimeType,
              data,
            },
          });
        } else if (isFileUrl(imageUrl) && !isYouTubeUrl(imageUrl)) {
          const { data, mimeType } = await fileUrlToBase64(imageUrl);
          parts.push({
            inlineData: {
              mimeType,
              data,
            },
          });
        }
      } catch (error) {
        console.error("❌ Failed to process media:", error);
      }
    }

    googleMessages.push({ role, parts });
  }

  return googleMessages;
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

function extractUserMessageContent(messages: any[]): string {
  const lastMessage = messages.at(-1);
  let userMessageContent = lastMessage?.content;

  if (Array.isArray(userMessageContent)) {
    const textContent = userMessageContent.find(
      (item: any) => item.type === "text"
    );
    userMessageContent = textContent?.text || "";
  }

  return userMessageContent || "";
}

function createStreamEncoder() {
  const encoder = new TextEncoder();

  return {
    encodeText: (text: string) => {
      return encoder.encode(`0:${JSON.stringify(text)}\n`);
    },
    encodeFinish: (finishReason: string) => {
      return encoder.encode(`d:{"finishReason":"${finishReason}"}\n`);
    },
    encodeError: (error: string) => {
      return encoder.encode(`3:${JSON.stringify(error)}\n`);
    },
  };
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

    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error("❌ GOOGLE_GENERATIVE_AI_API_KEY is not set");
      return NextResponse.json(
        { error: "GOOGLE_GENERATIVE_AI_API_KEY is not configured" },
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

    let systemPrompt = baseSystemPrompt;
    if (isWebSearchEnabled) {
      systemPrompt +=
        "\n\n- Web search is enabled. You have access to real-time information from Google Search.";
    }

    const userMessageContent = extractUserMessageContent(messages);

    const modelName = process.env.GOOGLE_MODEL_NAME || "gemini-2.0-lite";
    console.log(`🔵 Using Google Gemini model: ${modelName}`);

    let chat: Chat | null = null;
    if (userId) {
      chat = await handleChatPersistence(
        userId,
        clientChatId,
        userMessageContent,
        imageUrl
      );
    }

    console.log("🔵 Starting Google Gemini streaming...");
    console.log(`🔵 Web Search Enabled: ${isWebSearchEnabled ? "Yes" : "No"}`);

    try {
      const genAI = new GoogleGenerativeAI(
        process.env.GOOGLE_GENERATIVE_AI_API_KEY
      );

      const safetySettings = [
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
      ];

      const modelConfig: any = {
        model: modelName,
        safetySettings,
        systemInstruction: systemPrompt,
        generationConfig: {
          maxOutputTokens: 8192,
          temperature: 0.7,
        },
      };

      if (isWebSearchEnabled) {
        modelConfig.tools = [
          {
            googleSearch: {},
          },
        ];
      }

      const model = genAI.getGenerativeModel(modelConfig);

      const googleMessages = await convertToGoogleFormat(messages, imageUrl);

      const chatSession = model.startChat({
        history: googleMessages.slice(0, -1),
      });

      const lastMessage = googleMessages[googleMessages.length - 1];
      const lastMessageText = lastMessage.parts.find((p) => p.text)?.text || "";

      const result = await chatSession.sendMessageStream(lastMessage.parts);

      let fullText = "";

      const stream = new ReadableStream({
        async start(controller) {
          const streamEncoder = createStreamEncoder();

          try {
            for await (const chunk of result.stream) {
              const chunkText = chunk.text();
              fullText += chunkText;

              controller.enqueue(streamEncoder.encodeText(chunkText));

              await new Promise((resolve) => setTimeout(resolve, 20));
            }

            controller.enqueue(streamEncoder.encodeFinish("stop"));

            if (userId && chat?.id && fullText) {
              try {
                console.log("💾 Saving assistant message");
                await prisma.message.create({
                  data: {
                    chatId: chat.id,
                    role: "assistant",
                    content: fullText,
                    imageUrl: null,
                  },
                });
                console.log("✅ Assistant message saved");
              } catch (error) {
                console.error("❌ Error saving assistant message:", error);
              }
            }

            controller.close();
          } catch (error) {
            console.error("❌ Error in stream:", error);
            const errorMessage =
              error instanceof Error ? error.message : "Unknown error";
            controller.enqueue(streamEncoder.encodeError(errorMessage));
            controller.close();
          }
        },
      });

      const response = new NextResponse(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });

      if (chat) {
        response.headers.set("X-Chat-ID", chat.id);
      }

      console.log("✅ Returning streaming response");
      return response;
    } catch (streamError) {
      console.error("❌ Error in Google Gemini streaming:", streamError);
      console.error(
        "❌ Stream error details:",
        streamError instanceof Error ? streamError.stack : streamError
      );

      if (streamError instanceof Error) {
        const errorMessage = streamError.message;
        console.error("❌ Error message:", errorMessage);

        if (
          errorMessage.includes("401") ||
          errorMessage.includes("Unauthorized") ||
          errorMessage.includes("API key")
        ) {
          return NextResponse.json(
            { error: "Invalid Google API key or unauthorized" },
            { status: 401 }
          );
        }
        if (
          errorMessage.includes("404") ||
          errorMessage.includes("Not Found")
        ) {
          return NextResponse.json(
            { error: "Google API endpoint not found" },
            { status: 404 }
          );
        }
        if (errorMessage.includes("model") || errorMessage.includes("Model")) {
          return NextResponse.json(
            { error: `Model not found or unavailable: ${modelName}` },
            { status: 400 }
          );
        }
        if (errorMessage.includes("quota") || errorMessage.includes("limit")) {
          return NextResponse.json(
            { error: "API quota exceeded. Please try again later." },
            { status: 429 }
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
