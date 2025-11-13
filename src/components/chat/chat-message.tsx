"use client";

import type { Message } from "@/hooks/use-chat";
import { cn } from "@/lib/utils";
import { Copy, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "../ui/button";
import { useState } from "react";
import Image from "next/image";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface ChatMessageProps {
  message: Message;
  imageUrl?: string | null;
}

export function ChatMessage({ message, imageUrl }: ChatMessageProps) {
  const isAssistant = message.role === "assistant";
  const [hasCopied, setHasCopied] = useState(false);

  const onCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(message.content);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    }
  };

  return (
    <div
      className={cn(
        "flex items-start gap-4 group/message",
        !isAssistant && "justify-end"
      )}
    >
      <div
        className={cn(
          "flex flex-col",
          isAssistant ? "items-start" : "items-end"
        )}
      >
        <div
          className={cn(
            "space-y-2 rounded-lg px-3 py-1",
            isAssistant
              ? ""
              : "dark:bg-[#242628] bg-gray-100 dark:text-white text-black"
          )}
        >
          {imageUrl && (
            <div className="mb-2 rounded-lg overflow-hidden border">
              <Image
                src={imageUrl}
                alt="User upload"
                width={300}
                height={300}
                className="object-contain"
                unoptimized
              />
            </div>
          )}
          <div className="prose prose-sm dark:prose-invert text-[17px] md:text-[18px] max-w-none text-inherit">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                // Enhanced code blocks with syntax highlighting
                code({ node, className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || "");
                  const language = match ? match[1] : "";
                  const isInline = !className?.includes("language-");

                  if (!isInline && language) {
                    return (
                      <div className="relative group/code">
                        <SyntaxHighlighter
                          style={oneDark}
                          language={language}
                          PreTag="div"
                          customStyle={{
                            margin: 0,
                            borderRadius: "0.5rem",
                            fontSize: "0.875rem",
                            padding: "1rem",
                          }}
                          {...props}
                        >
                          {String(children).replace(/\n$/, "")}
                        </SyntaxHighlighter>
                        <Button
                          onClick={() => {
                            navigator.clipboard.writeText(String(children));
                          }}
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover/code:opacity-100 transition-opacity"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  }

                  return (
                    <code
                      className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm font-mono"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },

                // Enhanced blockquotes
                blockquote({ children }) {
                  return (
                    <blockquote className="border-l-4 border-blue-500 pl-4 py-2 my-4 bg-blue-50 dark:bg-blue-900/20 rounded-r">
                      {children}
                    </blockquote>
                  );
                },

                // Enhanced tables
                table({ children }) {
                  return (
                    <div className="overflow-x-auto my-4">
                      <table className="w-full border-collapse border border-gray-300 dark:border-gray-600 rounded-lg">
                        {children}
                      </table>
                    </div>
                  );
                },

                th({ children }) {
                  return (
                    <th className="border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-4 py-2 text-left font-semibold">
                      {children}
                    </th>
                  );
                },

                td({ children }) {
                  return (
                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-2">
                      {children}
                    </td>
                  );
                },

                // Enhanced lists
                ul({ children }) {
                  return <ul className="space-y-1 my-4 ml-4">{children}</ul>;
                },

                ol({ children }) {
                  return <ol className="space-y-1 my-4 ml-4">{children}</ol>;
                },

                li({ children }) {
                  return <li className="leading-relaxed">{children}</li>;
                },

                // Enhanced headings
                h1({ children }) {
                  return (
                    <h1 className="text-2xl font-bold my-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                      {children}
                    </h1>
                  );
                },

                h2({ children }) {
                  return (
                    <h2 className="text-xl font-semibold my-4">{children}</h2>
                  );
                },

                h3({ children }) {
                  return (
                    <h3 className="text-lg font-semibold my-3">{children}</h3>
                  );
                },

                // Enhanced paragraphs
                p({ children }) {
                  return <p className="my-3 leading-relaxed">{children}</p>;
                },

                // Enhanced links
                a({ href, children }) {
                  return (
                    <a
                      href={href}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {children}
                    </a>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        </div>

        {isAssistant && (
          <div className="flex items-center pt-2 opacity-0 group-hover/message:opacity-100 transition-opacity">
            <Button
              onClick={onCopy}
              variant="ghost"
              size="icon"
              className="h-8 w-8"
            >
              {hasCopied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

ChatMessage.displayName = "ChatMessage";
