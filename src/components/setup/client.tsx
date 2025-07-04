"use client";

import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import React, { useEffect, useState } from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../ui/input-otp";
import { Label } from "../ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Alert, AlertDescription } from "../ui/alert";
import {
  Loader2,
  Shield,
  CheckCircle2,
  XCircle,
  Home,
  AlertTriangle,
} from "lucide-react";

export const SetupPinClient = ({ token }: { token: string }) => {
  const router = useRouter();
  const { toast } = useToast();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isValidToken, setIsValidToken] = useState<boolean | null>(null);
  const [tokenError, setTokenError] = useState<string>("");

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifyingToken, setIsVerifyingToken] = useState(true);

  useEffect(() => {
    if (!token) {
      setIsValidToken(false);
      setTokenError("No invitation token provided");
      setIsVerifyingToken(false);
      return;
    }

    const verifyToken = async () => {
      try {
        const res = await fetch("/api/token/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        if (res.ok) {
          setUserEmail(data.email);
          setIsValidToken(true);
        } else {
          setTokenError(data.message || "Invalid or expired invitation token");
          setIsValidToken(false);
        }
      } catch (error) {
        setTokenError(
          "Failed to verify invitation. Please check your connection."
        );
        setIsValidToken(false);
      } finally {
        setIsVerifyingToken(false);
      }
    };
    verifyToken();
  }, [token]);

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (pin.length !== 4) {
      toast({
        variant: "destructive",
        title: "Invalid PIN",
        description: "PIN must be exactly 4 digits long.",
      });
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      toast({
        variant: "destructive",
        title: "Invalid PIN",
        description: "PIN must contain only numbers.",
      });
      return;
    }

    if (pin !== confirmPin) {
      toast({
        variant: "destructive",
        title: "PINs do not match",
        description: "Please ensure both PINs are identical.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/token/set-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, pin }),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Success!",
          description:
            "Your PIN has been set successfully. Redirecting to login...",
        });
        // Add a small delay to show the success message
        setTimeout(() => {
          router.push(`/login?email=${userEmail}`);
        }, 1500);
      } else {
        toast({
          variant: "destructive",
          title: "Failed to set PIN",
          description:
            data.message || "An error occurred while setting your PIN.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Network Error",
        description: "Unable to connect to the server. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoHome = () => {
    router.push("/");
  };

  // Loading state while verifying token
  if (isVerifyingToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <div className="text-center">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Verifying Invitation
                </h2>
                <p className="text-gray-500 mt-1 dark:text-gray-400">
                  Please wait while we verify your invitation...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state for invalid token
  if (!isValidToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 dark:from-red-950 dark:to-pink-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-950">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
            <CardTitle className="text-red-700 dark:text-red-400">
              Invalid Invitation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Alert className="mb-4 border-red-200 dark:border-red-950 bg-red-50 dark:bg-red-950">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                {tokenError}
              </AlertDescription>
            </Alert>
            <div className="space-y-3">
              <p className="text-gray-600 text-center dark:text-gray-400 dark:bg-gray-950">
                This invitation link is either invalid, expired, or has already
                been used.
              </p>
              <Button
                onClick={handleGoHome}
                className="w-full"
                variant="outline"
              >
                <Home className="h-4 w-4 mr-2" />
                Go to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main PIN setup form
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950 dark:to-emerald-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <Shield className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl text-gray-900 dark:text-gray-100">
            Set Up Your PIN
          </CardTitle>
          <p className="text-gray-500 mt-2 dark:text-gray-400">
            Create a secure 4-digit PIN for your account
          </p>
        </CardHeader>
        <CardContent>
          <div className="mb-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-950">
            <p className="text-sm px-4 py-2 text-blue-700 dark:text-blue-400 dark:bg-gray-950">
              <strong>Account:</strong> {userEmail}
            </p>
          </div>

          <form onSubmit={handleSetPin} className="space-y-6">
            <div className="space-y-2">
              <Label
                htmlFor="pin"
                className="text-sm font-medium text-gray-700 dark:text-gray-400 dark:bg-gray-950"
              >
                New 4-Digit PIN
              </Label>
              <div className="flex justify-center">
                <InputOTP
                  maxLength={4}
                  value={pin}
                  onChange={setPin}
                  className="gap-2"
                >
                  <InputOTPGroup>
                    <InputOTPSlot
                      index={0}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                    <InputOTPSlot
                      index={1}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                    <InputOTPSlot
                      index={2}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                    <InputOTPSlot
                      index={3}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="confirmPin"
                className="text-sm font-medium text-gray-700 dark:text-gray-400"
              >
                Confirm PIN
              </Label>
              <div className="flex justify-center">
                <InputOTP
                  maxLength={4}
                  value={confirmPin}
                  onChange={setConfirmPin}
                  className="gap-2"
                >
                  <InputOTPGroup>
                    <InputOTPSlot
                      index={0}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                    <InputOTPSlot
                      index={1}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                    <InputOTPSlot
                      index={2}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                    <InputOTPSlot
                      index={3}
                      className="w-12 h-12 text-lg font-semibold"
                    />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>

            {/* PIN match indicator */}
            {pin.length === 4 && confirmPin.length === 4 && (
              <div className="flex items-center justify-center space-x-2">
                {pin === confirmPin ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="text-sm text-green-600 font-medium">
                      PINs match!
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-600" />
                    <span className="text-sm text-red-600 font-medium">
                      PINs don't match
                    </span>
                  </>
                )}
              </div>
            )}

            <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-700">
                <strong>Security tip:</strong> Choose a PIN that's easy for you
                to remember but hard for others to guess. Avoid common patterns
                like 1234 or your birth year.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <Button
                type="submit"
                className="w-full h-11 text-base font-medium"
                disabled={
                  isLoading || pin.length !== 4 || confirmPin.length !== 4
                }
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Setting up PIN...
                  </>
                ) : (
                  <>
                    <Shield className="mr-2 h-4 w-4" />
                    Set PIN and Continue
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
