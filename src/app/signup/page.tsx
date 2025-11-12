import SignupForm from "@/components/signup-form";
import React, { Suspense } from "react";

function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}

export default SignupPage;
