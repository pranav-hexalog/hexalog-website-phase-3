"use client";

import { useId } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  resultSummary?: string;
};

export function SearchField({ value, onChange, placeholder, label, resultSummary }: Props) {
  const id = useId();
  return (
    <div role="search" className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex h-[53px] items-center gap-1.5 rounded-[5.367px] border-[0.894px] border-field-border bg-white px-[11.6px] transition-shadow focus-within:border-purple-bright focus-within:shadow-[0_0_0_3px_rgb(131_77_251/0.15)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/icons/search-icon.svg" alt="" aria-hidden className="size-[11.1px] shrink-0" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent font-inter text-[14px] font-medium text-deep-purple outline-none placeholder:text-[12.5px] placeholder:text-placeholder [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-[18px] leading-none text-muted transition-colors hover:bg-lavender hover:text-deep-purple"
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {resultSummary}
      </p>
    </div>
  );
}
