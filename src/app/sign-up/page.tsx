import { AuthForm } from "@/components/auth-form";

export default function SignUpPage() {
  return (
    <div className="flex justify-center py-8">
      <AuthForm mode="sign-up" />
    </div>
  );
}
