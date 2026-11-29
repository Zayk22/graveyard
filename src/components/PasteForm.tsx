"use client";

import { useState } from "react";
import { FIRST_VISIT_LINE } from "../ui-logic/copy";
import { Caretaker } from "./Caretaker";
import { LockIcon } from "./icons";

interface PasteFormProps {
  /** Seeds the textarea. Empty on first visit, the current alerts when reopened. */
  initialText: string;
  onSubmit: (text: string) => void;
  onTrySample: () => void;
  /** When given, a Cancel button is shown and the first-visit line is hidden. */
  onCancel?: () => void;
  error: string | null;
}

const PLACEHOLDER =
  "Debit Alert\nAmt: NGN 4,500.00\nDesc: ZapTunes Streaming\nDate: 15/06/2024";

const EXAMPLES = [
  "Debit Alert\nAmt: NGN 4,500.00\nDesc: ZapTunes Streaming\nDate: 15/06/2024",
  "Your account was debited NGN 2,500.00 for NeonBites Delivery on 01/06/2024",
  "Account Debit\nAmount: NGN 12,000.00\nDescription: GrimVault Backup Plan\nValue Date: 2024-03-10",
];

const BUTTON =
  "min-h-11 min-w-11 rounded-control px-5 py-2.5 text-sm font-bold cursor-pointer";

export function PasteForm({
  initialText,
  onSubmit,
  onTrySample,
  onCancel,
  error,
}: PasteFormProps) {
  const [text, setText] = useState(initialText);
  const reopened = onCancel !== undefined;

  return (
    <div className="grid gap-10 px-4 py-8 max-sm:px-5 min-[760px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[760px]:gap-12 min-[760px]:px-8 min-[760px]:py-12">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(text);
        }}
        noValidate
      >
        <h1 className="font-heading text-4xl leading-tight text-limestone max-sm:text-[30px] min-[760px]:text-5xl">
          Paste your debit alerts.
        </h1>
        <p className="mt-4 max-w-xl text-base text-fog max-sm:text-[15px]">
          Copy the debit texts or emails from your bank and paste them below.
          Graveyard finds the charges that keep coming back.
        </p>
        {!reopened && (
          <Caretaker className="mt-5 max-w-xl max-sm:text-base!">{FIRST_VISIT_LINE}</Caretaker>
        )}
        <label
          htmlFor="alerts-text"
          className="mt-6 block text-sm font-bold text-limestone"
        >
          Debit alerts
        </label>
        <textarea
          id="alerts-text"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={PLACEHOLDER}
          spellCheck={false}
          aria-invalid={error !== null}
          aria-describedby={error !== null ? "alerts-error" : undefined}
          className="mt-2 block w-full resize-y rounded-control max-sm:min-h-[180px] border border-grave bg-soil p-3 text-sm text-limestone placeholder:text-fog"
        />
        {error !== null && (
          <p
            id="alerts-error"
            role="alert"
            className="mt-2 text-sm text-zobo-text"
          >
            {error}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3 max-sm:flex-col max-sm:flex-nowrap">
          <button type="submit" className={`${BUTTON} bg-lamp text-stone-ink`}>
            Find hauntings
          </button>
          <button
            type="button"
            onClick={onTrySample}
            className={`${BUTTON} border border-fog bg-transparent text-limestone`}
          >
            Try with made-up alerts
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={`${BUTTON} border border-grave bg-transparent text-limestone max-sm:border-0 max-sm:text-fog max-sm:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp`}
            >
              Cancel
            </button>
          )}
        </div>
        <p className="mt-5 flex max-w-xl items-start gap-2 text-sm text-fog max-sm:mt-4 max-sm:text-[13px]">
          <LockIcon size={18} className="mt-0.5 shrink-0" />
          <span>
            Nothing leaves this browser. There is no bank login and no account,
            and the text you paste is never sent anywhere.
          </span>
        </p>
      </form>

      <aside className="min-w-0">
        <h2 className="font-heading text-xl text-limestone">
          What is a haunting?
        </h2>
        <p className="mt-2 text-sm text-fog">
          A charge that keeps coming back: three or more from the same place,
          for about the same amount, on a steady weekly, monthly or yearly
          rhythm.
        </p>
        <h2 className="mt-8 font-heading text-xl text-limestone">
          Alerts it can read
        </h2>
        <p className="mt-2 text-sm text-fog">
          Naira debit alerts in any of these shapes. Credit alerts are skipped.
        </p>
        <ul className="mt-4 space-y-3">
          {EXAMPLES.map((ex) => (
            <li
              key={ex}
              className="num whitespace-pre-line break-words rounded-control bg-soil p-3 text-xs text-fog"
            >
              {ex}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
