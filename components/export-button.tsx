"use client";

interface ExportButtonProps {
  onExport: () => void;
  disabled?: boolean;
}

export default function ExportButton({ onExport, disabled }: ExportButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onExport}
      aria-label="Export mockup as PNG"
      className="flex h-[30px] items-center gap-1.5 rounded-lg border border-[#171717] bg-[#171717] px-3 text-xs font-medium text-[#fafafa] transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
    >
      Export PNG
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M7 17 17 7M9 7h8v8" />
      </svg>
    </button>
  );
}
