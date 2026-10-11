"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Select } from "@/components/ui/select";

export function StatusFilterSelect({
  defaultValue,
  className,
}: {
  defaultValue: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const newStatus = event.target.value;
    const params = new URLSearchParams(searchParams.toString());
    const form = event.target.form;

    if (form) {
      const formData = new FormData(form);
      const qVal = formData.get("q");
      if (typeof qVal === "string") {
        if (qVal.trim()) {
          params.set("q", qVal.trim());
        } else {
          params.delete("q");
        }
      }
    }

    params.set("status", newStatus);
    params.delete("page");

    const query = params.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname);
    });
  }

  return (
    <Select
      aria-label="Filter by status"
      className={className}
      defaultValue={defaultValue}
      disabled={isPending}
      name="status"
      onChange={handleChange}
    >
      <option value="ALL">All statuses</option>
      <option value="ACTIVE">Active</option>
      <option value="INACTIVE">Inactive</option>
    </Select>
  );
}
