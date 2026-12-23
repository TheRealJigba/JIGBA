"use client";

import Link from "next/link";
import { useAccount } from "./AccountProvider";

export function AccountLink() {
  const { user, ready } = useAccount();
  if (!ready) return <span className="inline-block w-14" aria-hidden />;
  return (
    <Link
      href={user ? "/account" : "/account/login"}
      className="underline-offset-4 hover:underline"
    >
      {user ? "Account" : "Sign in"}
    </Link>
  );
}
