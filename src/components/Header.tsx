import { StoneMarkIcon } from "./icons";

interface HeaderProps {
  onReopenPaste: () => void;
}

export function Header({ onReopenPaste }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 px-4 py-4 max-sm:px-5 max-sm:py-2 min-[760px]:px-8">
      <div className="flex items-center gap-2.5 text-limestone">
        <StoneMarkIcon size={28} />
        <span className="font-heading text-xl">Graveyard</span>
      </div>
      <button
        type="button"
        onClick={onReopenPaste}
        aria-label="Paste more alerts"
        className="min-h-11 min-w-11 rounded-control border border-fog px-4 text-sm text-limestone hover:border-lamp hover:text-lamp focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp"
      >
        <span aria-hidden="true" className="max-sm:hidden">
          Paste more alerts
        </span>
        <span aria-hidden="true" className="sm:hidden">
          Paste alerts
        </span>
      </button>
    </header>
  );
}
