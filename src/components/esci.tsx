"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/auth/client";

export function Esci() {
  const router = useRouter();

  async function esci() {
    await authClient.signOut();
    router.replace("/accesso");
  }

  return (
    <button
      type="button"
      onClick={esci}
      className="flex min-h-11 items-center gap-2 self-start rounded-full border-[1.5px] border-primary px-4 font-semibold text-primary transition-colors hover:bg-accent"
    >
      <LogOut aria-hidden className="size-4" />
      Esci
    </button>
  );
}
