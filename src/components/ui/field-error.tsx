export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-rose-500">
      *
    </span>
  );
}

export function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) return null;
  return (
    <p className="text-xs font-medium text-rose-600" id={id} role="alert">
      {message}
    </p>
  );
}
