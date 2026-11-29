interface IconProps {
  /** Width and height in px. */
  size?: number;
  className?: string;
}

/** The Caretaker's lantern. */
export function LanternIcon({ size = 20, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M9 5a3 3 0 0 1 6 0" />
      <path d="M7 8h10" />
      <path d="M8 8l-1.5 9a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2L16 8" />
      <path d="M12 11c1.4 1.3 1.8 2.3 1.8 3.2a1.8 1.8 0 0 1-3.6 0c0-.9.4-1.9 1.8-3.2z" fill="currentColor" />
      <path d="M8 21h8" />
    </svg>
  );
}

/** Privacy lock: everything stays on the device. */
export function LockIcon({ size = 20, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </svg>
  );
}

/** The app mark: a small arched stone with a window. */
export function StoneMarkIcon({ size = 24, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M5 21V10a7 7 0 0 1 14 0v11z" />
      <path d="M10 15v-2.5a2 2 0 0 1 4 0V15z" fill="currentColor" />
      <path d="M3 21h18" />
    </svg>
  );
}
