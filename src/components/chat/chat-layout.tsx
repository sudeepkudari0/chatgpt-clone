"use client";

import { useChat } from "@ai-sdk/react";
import type { Message as VercelChatMessage } from "@ai-sdk/react";
import type { User } from "next-auth";
import { useRouter } from "next/navigation";
import { ChatMessages } from "./chat-messages";
import { ChatInput } from "./chat-input";
import { useEffect, useRef, useState, useCallback } from "react";
import { LogIn, Search, ArrowDown } from "lucide-react";
import { nanoid } from "nanoid";
import { useToast } from "@/hooks/use-toast";
import { getPresignedUrl } from "@/actions/r2";
import { v4 as uuidv4 } from "uuid";
import Image from "next/image";
import { useTheme } from "next-themes";
import { Button } from "../ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";

const promptSuggestions = [
  {
    title: "Got any creative ideas",
    subtitle: "for a 10 year old's birthday?",
  },
  { title: "Write a thank you note", subtitle: "to my interviewer" },
];

interface EmptyStateProps {
  append: (
    message: Omit<VercelChatMessage, "id">,
    options?: {
      body?: Record<string, any>;
    }
  ) => void;
  mode: string | undefined;
}

const EmptyState = ({ append, mode }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center text-center space-y-8">
    <div className="flex flex-row items-center justify-center">
      <Image
        src={mode === "dark" ? "/no-bg/logo-dark.png" : "/no-bg/logo-light.png"}
        alt="Chat-Gpt Clone Logo"
        width={1000}
        height={1000}
        className="w-[70px] h-auto object-cover"
      />
      <h2 className="text-[2.5rem] font-medium font-montserrat pt-2">
        Chat-Gpt{" "}
        <span className="font-bold bg-gradient-to-r from-purple-500 to-pink-500 text-transparent bg-clip-text">
          Clone
        </span>
      </h2>
    </div>
  </div>
);

type InitialMessage = VercelChatMessage & { imageUrl?: string | null };

interface ChatLayoutProps {
  initialMessages?: InitialMessage[];
  chatId?: string;
  user: User | null;
}

export function ChatLayout({
  initialMessages = [],
  chatId: initialChatId,
  user,
}: ChatLayoutProps) {
  const { theme } = useTheme();
  const router = useRouter();
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [currentChatId, setCurrentChatId] = useState(initialChatId);
  const [isWebSearchEnabled, setIsWebSearchEnabled] = useState(false);
  const [isRateLimitModalOpen, setIsRateLimitModalOpen] = useState(false);

  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const userScrollTimeoutRef = useRef<NodeJS.Timeout>();

  const [imageUrlMap, setImageUrlMap] = useState<Map<string, string | null>>(
    new Map(initialMessages.map((msg) => [msg.id, msg.imageUrl ?? null]))
  );

  const {
    messages,
    input,
    handleInputChange,
    setInput,
    handleSubmit: originalHandleSubmit,
    isLoading,
    stop,
    append,
    setMessages,
  } = useChat({
    api: "/api/chat",
    initialMessages: initialMessages.map(({ imageUrl, ...rest }) => rest),
    onResponse: (response) => {
      console.log("🔵 Chat response status:", response.status);
      if (response.status === 429) {
        setIsRateLimitModalOpen(true);
        const lastUserMessageIndex = messages.findLastIndex(
          (m) => m.role === "user"
        );
        if (lastUserMessageIndex !== -1) {
          setMessages(messages.slice(0, lastUserMessageIndex));
        }
      }

      if (response.status === 401) {
        console.error("Unauthorized");
      }

      if (response.status !== 200) {
        console.error(
          "❌ Non-200 response:",
          response.status,
          response.statusText
        );
        response.text().then((text) => console.error("Response body:", text));
      }

      const newChatId = response.headers.get("X-Chat-ID");
      if (user) {
        if (!currentChatId && newChatId) {
          window.history.pushState(null, "", `/chat/${newChatId}`);
          setCurrentChatId(newChatId);
          router.refresh();
        }
      }
    },
    onError: (error) => {
      console.error("❌ Chat error:", error);
    },
    onFinish: (message) => {
      console.log("✅ Chat finished, message:", message);
      if (!currentChatId) {
        router.refresh();
      }
    },
  });

  const checkScrollButton = useCallback(() => {
    if (!chatContainerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isScrollable = scrollHeight > clientHeight;
    const isNearBottom = scrollTop + clientHeight >= scrollHeight - 50;

    const shouldShow = isScrollable && !isNearBottom && messages.length > 0;

    setShowScrollButton(shouldShow);
  }, [messages.length]);

  const handleScroll = useCallback(() => {
    if (!chatContainerRef.current) return;

    setIsUserScrolling(true);

    if (userScrollTimeoutRef.current) {
      clearTimeout(userScrollTimeoutRef.current);
    }

    userScrollTimeoutRef.current = setTimeout(() => {
      setIsUserScrolling(false);
    }, 150);

    checkScrollButton();
  }, [checkScrollButton]);

  const scrollToBottom = useCallback(() => {
    if (!chatContainerRef.current) return;

    chatContainerRef.current.scrollTo({
      top: chatContainerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    checkScrollButton();
  }, [messages, checkScrollButton]);

  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container) return;

    container.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      container.removeEventListener("scroll", handleScroll);
      if (userScrollTimeoutRef.current) {
        clearTimeout(userScrollTimeoutRef.current);
      }
    };
  }, [handleScroll]);

  useEffect(() => {
    const handleResize = () => {
      checkScrollButton();
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [checkScrollButton]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() && !uploadedImageUrl) return;

    if (!user && messages.filter((m) => m.role === "user").length >= 5) {
      setIsRateLimitModalOpen(true);
      return;
    }
    const newMessageId = nanoid();

    if (uploadedImageUrl) {
      setImageUrlMap((prev) =>
        new Map(prev).set(newMessageId, uploadedImageUrl)
      );
    }

    append(
      { id: newMessageId, role: "user", content: input },
      {
        body: {
          chatId: currentChatId,
          imageUrl: uploadedImageUrl,
          isWebSearchEnabled,
        },
      }
    );

    setFilePreview(null);
    setUploadedImageUrl(null);
    setInput("");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Image size should be less than 5MB",
      });
      return;
    }

    setIsUploading(true);
    setFilePreview(URL.createObjectURL(file));

    try {
      const fileExtension = file.name.split(".").pop();
      const uniqueKey = `${uuidv4()}.${fileExtension}`;

      const { result, error } = await getPresignedUrl(uniqueKey);

      if (error || !result?.presignedUrl || !result?.publicUrl) {
        throw new Error((error as any)?.message || "Failed to get upload URL");
      }

      const response = await fetch(result.presignedUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to upload file to R2");
      }

      setUploadedImageUrl(result.publicUrl);
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: (error as Error).message || "Could not upload image.",
      });
      setFilePreview(null);
    } finally {
      setIsUploading(false);
    }
  };

  const onFileRemove = () => {
    setFilePreview(null);
    setUploadedImageUrl(null);
  };

  const showWebSearchStatus =
    isLoading &&
    isWebSearchEnabled &&
    messages.length > 0 &&
    messages[messages.length - 1]?.role === "user";

  const hasMessages = messages.length > 0;

  if (!hasMessages) {
    return (
      <div className="relative flex flex-col h-full">
        <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 space-y-8">
          <EmptyState append={append} mode={theme} />

          <div className="w-full max-w-2xl">
            <ChatInput
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={handleSubmit}
              isLoading={isLoading}
              isUploading={isUploading}
              stop={stop}
              filePreview={filePreview}
              onFileChange={handleFileChange}
              onFileRemove={onFileRemove}
              isWebSearchEnabled={isWebSearchEnabled}
              onWebSearchChange={setIsWebSearchEnabled}
            />
            <p className="hidden md:block text-center text-xs text-muted-foreground pt-2">
              Chat-Gpt Clone can make mistakes. Consider checking important
              information.
            </p>
          </div>
        </div>

        <AlertDialog open={isRateLimitModalOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>You've Reached the Free Limit</AlertDialogTitle>
              <AlertDialogDescription>
                Thanks for trying out Chat-Gpt Clone! To continue your
                conversation without limits, please log in or create an account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction
                onClick={() => router.push("/login")}
                className="w-full"
              >
                <LogIn className="mr-2 h-4 w-4" />
                Login to Continue
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col h-full">
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 pt-20 md:pt-[150px]"
      >
        {showWebSearchStatus && (
          <div className="flex items-center justify-center gap-2 text-muted-foreground animate-in fade-in duration-500">
            <Search className="h-4 w-4 animate-spin" />
            <span>Searching the web...</span>
          </div>
        )}
        <ChatMessages messages={messages} imageUrlMap={imageUrlMap} />
      </div>

      {}
      {showScrollButton && (
        <div className="absolute bottom-[150px] left-1/2 transform -translate-x-1/2 z-10">
          <Button
            onClick={scrollToBottom}
            size="icon"
            variant="outline"
            className="h-10 w-10 rounded-xl shadow-lg bg-background/80 backdrop-blur-sm border-2 hover:bg-background/90 transition-all duration-200"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="p-4 md:p-6 pt-0 md:pt-4 bg-background w-full max-w-2xl mx-auto">
        <ChatInput
          input={input}
          handleInputChange={handleInputChange}
          handleSubmit={handleSubmit}
          isLoading={isLoading}
          isUploading={isUploading}
          stop={stop}
          filePreview={filePreview}
          onFileChange={handleFileChange}
          onFileRemove={onFileRemove}
          isWebSearchEnabled={isWebSearchEnabled}
          onWebSearchChange={setIsWebSearchEnabled}
        />
        <p className="hidden md:block text-center text-xs text-muted-foreground pt-2">
          Chat-Gpt Clone can make mistakes. Consider checking important
          information.
        </p>
      </div>

      <AlertDialog open={isRateLimitModalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>You've Reached the Free Limit</AlertDialogTitle>
            <AlertDialogDescription>
              Thanks for trying out Chat-Gpt Clone! To continue your
              conversation without limits, please log in or create an account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => router.push("/login")}
              className="w-full"
            >
              <LogIn className="mr-2 h-4 w-4" />
              Login to Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
