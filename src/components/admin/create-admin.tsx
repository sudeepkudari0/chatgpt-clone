"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";

export function CreateInitialAdmin() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleCreateAdmin = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/create-initial-admin", {
        method: "POST",
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success!",
          description: data.message,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Operation Failed",
          description: data.message || "An unknown error occurred.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Network Error",
        description: "Could not connect to the server.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto mt-10">
      <CardHeader>
        <CardTitle>Initial Admin Setup</CardTitle>
        <CardDescription>
          This will create the first administrator account if one does not
          already exist. The credentials are taken from your environment
          variables.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          onClick={handleCreateAdmin}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Processing..." : "Create Initial Admin Account"}
        </Button>
      </CardContent>
    </Card>
  );
}
