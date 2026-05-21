import { AuthForm } from "@/components/auth/auth-form";
import { RedirectIfAuthenticated } from "@/components/auth/redirect-if-authenticated";

export default function SignupPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <RedirectIfAuthenticated />
      <AuthForm mode="signup" />
    </div>
  );
}
