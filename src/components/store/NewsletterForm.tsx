"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  return done ? (
    <p className="mt-4 flex items-center gap-2 text-sm text-sage-700">
      <Check className="h-4 w-4" /> Thanks — you’re subscribed.
    </p>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (email.includes("@")) setDone(true);
      }}
      className="mt-4 flex items-center gap-2"
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className="input flex-1"
      />
      <button type="submit" className="btn-primary shrink-0 px-4" aria-label="Subscribe">
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
