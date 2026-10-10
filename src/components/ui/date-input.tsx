import type { InputHTMLAttributes } from "react";

import { Input } from "@/components/ui/input";

export function DateInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <Input type="date" {...props} />;
}
