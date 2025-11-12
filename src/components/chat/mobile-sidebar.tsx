"use client";

import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  LogOut,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  SquarePen,
  MoreHorizontal,
  Copy,
  Check,
  Share,
} from "lucide-react";
import type { User } from "next-auth";
import type { Chat } from "@prisma/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { signOut } from "next-auth/react";
import { UserIcon } from "lucide-react";
import { ThemeToggle } from "../theme-toggle";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { useState } from "react";
import { Input } from "../ui/input";

interface MobileSidebarProps {
  user: User;
  chats: (Chat & { messages: { content: string }[] })[];
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function MobileSidebar({
  chats,
  isOpen,
  setIsOpen,
  user,
}: MobileSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeChatId = pathname.includes("/chat/")
    ? pathname.split("/").pop()
    : null;

  const handleDelete = async (chatId: string) => {
    try {
      await fetch("/api/chat/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId }),
      });
      router.refresh();
      if (activeChatId === chatId) {
        router.push("/");
      }
    } catch (error) {
      console.error("Failed to delete chat", error);
    }
  };

  const handleShare = async (chatId: string) => {
    setIsSharing(true);
    setShareDialogOpen(true);
    try {
      const response = await fetch("/api/chat/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId }),
      });

      if (response.ok) {
        const data = await response.json();
        const fullUrl = `${window.location.origin}/share/${data.sharePath}`;
        setShareUrl(fullUrl);
      } else {
        console.error("Failed to share chat");
      }
    } catch (error) {
      console.error("Failed to share chat", error);
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy to clipboard", error);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent side="left" className="p-0 w-64">
        <div className="flex flex-col h-full">
          <SheetHeader className="p-4 border-b">
            <Link
              href="/"
              className="flex items-center gap-2"
              onClick={() => setIsOpen(false)}
            >
              <Image
                src="/logo.png"
                alt="Chat-Gpt Clone"
                width={1000}
                height={100}
                className="h-auto w-[150px] mr-2 rounded"
              />
            </Link>
          </SheetHeader>
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-2">
              <Button
                asChild
                variant="ghost"
                className="w-full"
                size="sm"
                onClick={() => setIsOpen(false)}
              >
                <Link href="/">
                  <SquarePen className=" h-4 w-4 text-black dark:text-white" />
                  New Chat
                </Link>
              </Button>
            </div>
            <ScrollArea className="flex-1 px-2">
              <div className="space-y-1">
                {chats.map((chat) => {
                  const isActive = activeChatId === chat.id;

                  return (
                    <div key={chat.id} className="relative">
                      <Button
                        asChild
                        variant={isActive ? "secondary" : "ghost"}
                        className="w-full justify-start pr-10"
                        onClick={() => setIsOpen(false)}
                      >
                        <Link href={`/chat/${chat.id}`} className="truncate">
                          <MessageSquare className="mr-2 h-4 w-4" />
                          {chat.messages[0]?.content.substring(0, 20) ||
                            "New Chat"}
                        </Link>
                      </Button>

                      {isActive && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="">
                            <DropdownMenuItem
                              onClick={() => {
                                handleShare(chat.id);
                              }}
                            >
                              <Share className="h-4 w-4" />
                              Share
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Are you sure?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will permanently delete your chat
                                    history.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(chat.id)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
          <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Share Chat</DialogTitle>
                <DialogDescription>
                  Anyone with this link can view this chat conversation.
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center space-x-2">
                <div className="grid flex-1 gap-2">
                  {shareUrl ? (
                    <Input
                      id="share-url"
                      defaultValue={shareUrl}
                      readOnly
                      className="h-9"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Generating link...
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="px-3"
                  disabled={!shareUrl}
                  onClick={handleCopy}
                >
                  <span className="sr-only">Copy</span>
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <div className="p-2 border-t">
            {user ? (
              <DropdownMenu>
                <div className="flex items-center gap-2 w-full justify-between">
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-start p-2 h-auto"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={user.image || ""}
                            alt={user.name || "User"}
                          />
                          <AvatarFallback>
                            <UserIcon />
                          </AvatarFallback>
                        </Avatar>
                        {isOpen && (
                          <div className="flex flex-col items-start text-left truncate">
                            <span className="text-sm font-medium ">
                              {user.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {user.email}
                            </span>
                          </div>
                        )}
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <ThemeToggle className="border px-1" />
                </div>
                <DropdownMenuContent
                  className="w-56 mb-2"
                  align="start"
                  side="right"
                >
                  <DropdownMenuLabel>{user.name}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => signOut({ callbackUrl: "/login" })}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className={cn("flex gap-2", isOpen && "flex-col")}>
                <Button asChild variant="ghost" className="flex-1">
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild className="flex-1">
                  <Link href="/signup">Sign Up</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
