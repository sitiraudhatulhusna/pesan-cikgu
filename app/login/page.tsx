import { Suspense } from "react";
import { AuthGatePage } from "@/routes/AuthGatePage";

export default function LoginPage() {
  return (
    <Suspense>
      <AuthGatePage mode="login" />
    </Suspense>
  );
}
