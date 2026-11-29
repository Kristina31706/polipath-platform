"use client";

/** A submit button that asks "are you sure?" first. Use inside a <form action={...}>. */
export function ConfirmButton({ message, children, className = "text-sm text-brick underline underline-offset-2" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
