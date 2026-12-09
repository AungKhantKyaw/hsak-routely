import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export default function LoginPage() {
  return (
    <div className="flex justify-center py-4 sm:py-10">
      <AuthShell>
        <AuthForm mode="login" />
      </AuthShell>
    </div>
  );
}
