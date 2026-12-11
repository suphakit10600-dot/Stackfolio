"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { sendContactMessage } from "@/app/[locale]/_actions/contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { contactFormSchema, type ContactFormValues } from "@/lib/validations/contact";

type FormLabels = Dictionary["contact"]["form"];

/** Maps a validation code from the schema to the visitor's language. */
function errorText(labels: FormLabels, code: string | undefined): string | undefined {
  if (!code) return undefined;
  return code in labels.errors
    ? labels.errors[code as keyof FormLabels["errors"]]
    : labels.errors.invalid;
}

export function ContactForm({
  locale,
  labels,
}: {
  locale: Locale;
  labels: FormLabels;
}) {
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", message: "", website: "" },
  });

  async function onSubmit(values: ContactFormValues) {
    try {
      const result = await sendContactMessage(values, locale);
      if (result.ok) {
        reset();
        setSent(true);
        return;
      }
      setError("root", { message: result.reason });
    } catch {
      setError("root", { message: "failed" });
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-6"
      >
        <CheckCircle2 className="size-8 text-success" aria-hidden="true" />
        <p className="text-lg font-semibold">{labels.successTitle}</p>
        <p className="text-sm text-muted-foreground">{labels.successText}</p>
        <Button variant="outline" size="sm" onClick={() => setSent(false)}>
          {labels.another}
        </Button>
      </div>
    );
  }

  const nameError = errorText(labels, errors.name?.message);
  const emailError = errorText(labels, errors.email?.message);
  const messageError = errorText(labels, errors.message?.message);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <h3 className="text-lg font-semibold">{labels.heading}</h3>

      {/* Honeypot: invisible to people and assistive tech, tempting to bots. */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-name">{labels.name}</Label>
        <Input
          id="contact-name"
          autoComplete="name"
          maxLength={100}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "contact-name-error" : undefined}
          {...register("name")}
        />
        {nameError ? (
          <p id="contact-name-error" role="alert" className="text-xs text-destructive">
            {nameError}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-email">{labels.email}</Label>
        <Input
          id="contact-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "contact-email-error" : undefined}
          {...register("email")}
        />
        {emailError ? (
          <p id="contact-email-error" role="alert" className="text-xs text-destructive">
            {emailError}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message">{labels.message}</Label>
        <Textarea
          id="contact-message"
          rows={5}
          maxLength={4000}
          aria-invalid={messageError ? true : undefined}
          aria-describedby={messageError ? "contact-message-error" : undefined}
          {...register("message")}
        />
        {messageError ? (
          <p id="contact-message-error" role="alert" className="text-xs text-destructive">
            {messageError}
          </p>
        ) : null}
      </div>

      {errors.root?.message ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {errorText(labels, errors.root.message)}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader className="animate-spin" aria-hidden="true" />
          ) : (
            <Send aria-hidden="true" />
          )}
          {isSubmitting ? labels.sending : labels.send}
        </Button>
        <p className="text-xs text-muted-foreground">{labels.note}</p>
      </div>
    </form>
  );
}
