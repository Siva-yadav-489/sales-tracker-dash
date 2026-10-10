import { Button } from "@/components/ui/button";

export function SubmitArrow({ label }: { label: string }) {
  return (
    <Button aria-label={label} className="size-10 shrink-0 px-0" type="submit">
      <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24">
        <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    </Button>
  );
}
