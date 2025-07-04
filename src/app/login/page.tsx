import LoginForm from "@/components/login-form";
import React, { Suspense } from "react";

function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

export default LoginPage;
