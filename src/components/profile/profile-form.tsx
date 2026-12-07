"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction } from "@/actions/profile/profile.service";
import type { ProfileFormState } from "@/actions/profile/profile.types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

const initialState: ProfileFormState = { success: false };

export function ProfileForm({
  initialValues,
}: {
  initialValues: {
    name: string;
    brandName: string;
    email: string;
    phone: string | null;
  };
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(updateProfileAction, initialState);

  const [name, setName] = useState(initialValues.name);
  const [brandName, setBrandName] = useState(initialValues.brandName);
  const [email, setEmail] = useState(initialValues.email);
  const [phone, setPhone] = useState(initialValues.phone ?? "");

  const [showSignoutConfirm, setShowSignoutConfirm] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isDirty =
    name !== initialValues.name ||
    brandName !== initialValues.brandName ||
    email !== initialValues.email ||
    phone !== (initialValues.phone ?? "");

  function handleDiscard() {
    setName(initialValues.name);
    setBrandName(initialValues.brandName);
    setEmail(initialValues.email);
    setPhone(initialValues.phone ?? "");
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/login");
          },
        },
      });
    } catch {
      const form = document.createElement("form");
      form.method = "POST";
      form.action = "/api/auth/sign-out";
      document.body.appendChild(form);
      form.submit();
    } finally {
      setIsSigningOut(false);
      setShowSignoutConfirm(false);
    }
  }

  return (
    <div className="space-y-6">
      <form action={formAction} className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs">
        <div className="border-b border-gray-100 pb-4 mb-5">
          <h2 className="text-base font-bold text-gray-900">Personal & Business Information</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Update your business dairy brand name, contact details, and display preferences.
          </p>
        </div>

        {state.error ? (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800">
            {state.error}
          </div>
        ) : null}

        {state.success && state.data?.message ? (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
            {state.data.message}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              name="name"
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Siva Kumar"
              required
              value={name}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="brandName">Dairy / Brand Name</Label>
            <Input
              id="brandName"
              name="brandName"
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Sri Krishna Dairy"
              required
              value={brandName}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. vendor@example.com"
              required
              type="email"
              value={email}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="phone">Contact Number</Label>
            <Input
              id="phone"
              name="phone"
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              type="tel"
              value={phone}
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-gray-100 pt-5">
          {isDirty ? (
            <Button
              disabled={isPending}
              onClick={handleDiscard}
              type="button"
              variant="outline"
            >
              Discard Changes
            </Button>
          ) : null}
          <Button
            className="bg-brand-primary hover:bg-brand-primary-hover text-white shadow-xs font-semibold rounded-xl"
            disabled={isPending || !isDirty}
            type="submit"
          >
            {isPending ? "Saving changes…" : "Save Changes"}
          </Button>
        </div>
      </form>

      {/* Sign Out Card */}
      <div className="rounded-2xl border border-red-100 bg-red-50/30 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Sign Out</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Sign out of your MilkKaatha vendor account on this device.
          </p>
        </div>
        <Button
          className="rounded-xl font-semibold shadow-xs"
          disabled={isSigningOut}
          onClick={() => setShowSignoutConfirm(true)}
          type="button"
          variant="destructive"
        >
          {isSigningOut ? "Signing out…" : "Sign Out"}
        </Button>
      </div>

      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel="Sign Out"
        description="Are you sure you want to sign out of your MilkKaatha account?"
        isOpen={showSignoutConfirm}
        isPending={isSigningOut}
        onClose={() => setShowSignoutConfirm(false)}
        onConfirm={handleSignOut}
        title="Sign Out"
        variant="destructive"
      />
    </div>
  );
}
