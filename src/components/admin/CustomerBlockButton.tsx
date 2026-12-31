"use client";

import { useTransition } from "react";
import { toggleCustomerBlock } from "@/app/admin/_actions/config";

export function CustomerBlockButton({ id, blocked }: { id: string; blocked: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => toggleCustomerBlock(id, !blocked))}
      disabled={pending}
      className={blocked ? "btn-outline py-1.5 text-xs" : "btn py-1.5 text-xs text-sale hover:bg-sale/10"}
    >
      {blocked ? "Unblock" : "Block"}
    </button>
  );
}
