"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

type Step = "enterEmail" | "enterOtp" | "resetPin";

export default function ForgotPinPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>("enterEmail");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch("/api/fpin/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Check your email", description: data.message });
        setStep("enterOtp");
        setResendCooldown(60);
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: data.message || "An unexpected error occurred.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send OTP.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch("/api/fpin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      if (res.ok) {
        toast({
          title: "Success",
          description: "OTP verified. You can now set a new PIN.",
        });
        setStep("resetPin");
      } else {
        const data = await res.json();
        toast({
          variant: "destructive",
          title: "Verification Failed",
          description: data.message,
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to verify OTP.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length !== 4) {
      toast({
        variant: "destructive",
        title: "Invalid PIN",
        description: "Your new PIN must be 4 digits.",
      });
      return;
    }
    if (newPin !== confirmPin) {
      toast({
        variant: "destructive",
        title: "PINs do not match",
        description: "Please ensure both PINs are the same.",
      });
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/fpin/setup-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPin }),
      });
      if (res.ok) {
        toast({
          title: "Success!",
          description: "Your PIN has been reset. Please log in.",
        });
        router.push("/login");
      } else {
        const data = await res.json();
        toast({
          variant: "destructive",
          title: "Error",
          description: data.message,
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to reset PIN.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <Link href="/" className="mb-4 inline-block">
            <Image
              src="/logo.png"
              alt="Chat-Gpt Clone"
              width={120}
              height={28}
              className="mx-auto"
            />
          </Link>
          <CardTitle className="text-2xl">Forgot Your PIN?</CardTitle>
          <CardDescription>
            {step === "enterEmail" &&
              "Enter your email to receive a reset code."}
            {step === "enterOtp" && `We've sent a 4-digit code to ${email}.`}
            {step === "resetPin" && "Create a new, secure 4-digit PIN."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "enterEmail" && (
            <form onSubmit={handleSendOtp} className="grid gap-4">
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
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Sending..." : "Send Reset Code"}
              </Button>
            </form>
          )}

          {step === "enterOtp" && (
            <form onSubmit={handleVerifyOtp} className="grid gap-6">
              <div className="grid gap-2 text-center">
                <Label htmlFor="otp">Enter OTP Code</Label>
                <div className="flex justify-center">
                  <InputOTP
                    id="otp"
                    maxLength={4}
                    value={otp}
                    onChange={setOtp}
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
                {isLoading ? "Verifying..." : "Verify Code"}
              </Button>
              <div className="text-center text-sm">
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  disabled={resendCooldown > 0 || isLoading}
                  className="underline font-medium text-primary disabled:text-muted-foreground disabled:no-underline"
                >
                  {resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : "Didn't receive a code? Resend"}
                </button>
              </div>
            </form>
          )}

          {step === "resetPin" && (
            <form
              onSubmit={handleResetPin}
              className="flex flex-col gap-4 items-center"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="newPin">New 4-Digit PIN</Label>

                <InputOTP
                  id="newPin"
                  maxLength={4}
                  value={newPin}
                  onChange={setNewPin}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="confirmPin">Confirm New PIN</Label>
                <InputOTP
                  id="confirmPin"
                  maxLength={4}
                  value={confirmPin}
                  onChange={setConfirmPin}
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
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Saving..." : "Reset PIN"}
              </Button>
            </form>
          )}
          <div className="mt-4 text-center text-sm">
            <Link href="/login" className="underline font-medium">
              Back to Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
