import { Suspense } from "react";
import { AuthGatePage } from "@/routes/AuthGatePage";

export default function DaftarPage() {
  return (
    <Suspense>
      <AuthGatePage mode="signup" />
    </Suspense>
  );
}
