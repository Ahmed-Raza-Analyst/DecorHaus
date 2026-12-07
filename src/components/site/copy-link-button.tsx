"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

export function CopyLinkButton({ label, copiedLabel }: { label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button type="button" onClick={() => void copy()} className="chip hover:border-cobalt">
      {copied ? <Check className="size-3 text-turquoise" aria-hidden="true" /> : <Link2 className="size-3" aria-hidden="true" />}
      {copied ? copiedLabel : label}
    </button>
  );
}
