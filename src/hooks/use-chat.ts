import { useState, useCallback, useRef } from "react";

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
}

export interface UseChatOptions {
  api: string;
  initialMessages?: Message[];
  onResponse?: (response: Response) => void;
  onError?: (error: Error) => void;
  onFinish?: (message: Message) => void;
}

export interface UseChatReturn {
  messages: Message[];
  input: string;
  handleInputChange: (
    e:
      | React.ChangeEvent<HTMLTextAreaElement>
      | React.ChangeEvent<HTMLInputElement>
  ) => void;
  setInput: (input: string) => void;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
  stop: () => void;
  append: (
    message: Omit<Message, "id"> | Message,
    options?: { body?: Record<string, any> }
  ) => void;
  setMessages: (messages: Message[]) => void;
}

export function useChat({
  api,
  initialMessages = [],
  onResponse,
  onError,
  onFinish,
}: UseChatOptions): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleInputChange = useCallback(
    (
      e:
        | React.ChangeEvent<HTMLTextAreaElement>
        | React.ChangeEvent<HTMLInputElement>
    ) => {
      setInput(e.target.value);
    },
    []
  );

  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  }, []);

  const append = useCallback(
    async (
      message: Omit<Message, "id"> | Message,
      options?: { body?: Record<string, any> }
    ) => {
      const userMessage =
        "id" in message ? message : { ...message, id: generateId() };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch(api, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: [...messages, userMessage],
            ...options?.body,
          }),
          signal: abortController.signal,
        });

        if (onResponse) {
          onResponse(response);
        }

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        if (!response.body) {
          throw new Error("Response body is null");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let assistantMessageId = generateId();
        let assistantContent = "";
        let isFirstChunk = true;

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (!line.trim()) continue;

            try {
              // Parse the SSE format: "0:"text"" or "d:{...}"
              if (line.startsWith("0:")) {
                // Text chunk
                const textData = line.slice(2);
                const text = JSON.parse(textData);
                assistantContent += text;

                if (isFirstChunk) {
                  // Add new assistant message
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: assistantMessageId,
                      role: "assistant",
                      content: assistantContent,
                    },
                  ]);
                  isFirstChunk = false;
                } else {
                  // Update existing assistant message
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantMessageId
                        ? { ...msg, content: assistantContent }
                        : msg
                    )
                  );
                }
              } else if (line.startsWith("d:")) {
                // Done/finish reason
                const finishData = JSON.parse(line.slice(2));
                console.log("Finish reason:", finishData.finishReason);
              } else if (line.startsWith("3:")) {
                // Error
                const errorData = JSON.parse(line.slice(2));
                throw new Error(errorData);
              }
            } catch (parseError) {
              console.error("Error parsing chunk:", parseError, "Line:", line);
            }
          }
        }

        const finalMessage: Message = {
          id: assistantMessageId,
          role: "assistant",
          content: assistantContent,
        };

        if (onFinish) {
          onFinish(finalMessage);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          console.log("Stream aborted by user");
        } else {
          console.error("Error in chat stream:", error);
          if (onError && error instanceof Error) {
            onError(error);
          }
        }
      } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    },
    [api, messages, onResponse, onError, onFinish]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!input.trim() || isLoading) return;

      const userMessage: Message = {
        id: generateId(),
        role: "user",
        content: input,
      };

      setInput("");
      append(userMessage);
    },
    [input, isLoading, append]
  );

  return {
    messages,
    input,
    handleInputChange,
    setInput,
    handleSubmit,
    isLoading,
    stop,
    append,
    setMessages,
  };
}

// Helper function to generate unique IDs
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
