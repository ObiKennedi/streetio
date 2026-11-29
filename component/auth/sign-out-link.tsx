"use client";

import { authClient } from "@/lib/auth-client";

export default function SignOutLink() {
  return (
    <button
      type="button"
      className="btn btn--quiet"
      onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => window.location.assign("/") } })}
    >
      Sign out
    </button>
  );
}
