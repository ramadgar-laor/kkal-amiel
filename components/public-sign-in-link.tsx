"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Shown in the header to visitors who aren't signed in (mainly ambassadors
// on the public /register page), so there's a clear way to the sign-in
// page besides the logo. Hidden on /login itself, where it would point to
// the page they're already on.
export function PublicSignInLink({ label }: { label: string }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/login")) return null;

  return (
    <Link
      href="/login"
      className="whitespace-nowrap rounded-md bg-(--color-brand) px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-(--color-brand-dark) transition"
    >
      {label}
    </Link>
  );
}
