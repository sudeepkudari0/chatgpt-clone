"use client";

import { Suspense, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
// import { CreateInitialAdmin } from "@/components/admin/create-admin";

export default function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const emailFromParams = searchParams.get("email");
  const [email, setEmail] = useState(emailFromParams || "");
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (emailFromParams) {
      setEmail(emailFromParams);
    }
  }, [emailFromParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (pin.length < 4) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: "Please enter a 4-digit PIN.",
      });
      return;
    }

    setIsLoading(true);

    const result = await signIn("credentials", {
      redirect: false,
      email,
      pin,
    });

    if (result?.error) {
      setIsLoading(false);
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: "Invalid email or PIN. Please try again.",
      });
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="mb-4">
            <Image
              src="/logo.png"
              alt="Dharz AI"
              width={150}
              height={35}
              className="h-auto w-[150px] rounded"
            />
          </Link>
          <h2 className="text-2xl font-bold tracking-tight">Welcome Back</h2>
          <p className="text-sm text-muted-foreground">
            Sign in with your email and 4-digit PIN.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-6">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pin" className="flex items-center justify-between">
              <span>4-Digit PIN</span>
              <Link
                href="/fpin"
                className="text-sm text-blue-600 hover:underline"
              >
                Forgot PIN?
              </Link>
            </Label>
            <div className="flex justify-center">
              <InputOTP
                id="pin"
                maxLength={4}
                value={pin}
                onChange={(value) => setPin(value)}
                disabled={isLoading}
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                </InputOTPGroup>
              </InputOTP>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Logging in..." : "Sign In"}
          </Button>
        </form>
      </div>
      {/* <CreateInitialAdmin /> */}
    </div>
  );
}
