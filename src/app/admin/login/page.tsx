import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm py-16">
      <h1 className="font-display text-4xl">Admin sign in</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        We email you a one-time link. No password.
      </p>
      <LoginForm />
    </div>
  );
}
