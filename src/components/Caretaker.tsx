import type { ReactNode } from "react";
import { LanternIcon } from "./icons";

interface CaretakerProps {
  children: ReactNode;
  className?: string;
}

/** The voice of the app: a lantern icon and a line of text. No mascot. */
export function Caretaker({ children, className }: CaretakerProps) {
  return (
    <p
      className={`flex items-start gap-3 font-heading text-lg leading-snug text-lamp ${className ?? ""}`}
    >
      <LanternIcon size={24} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
