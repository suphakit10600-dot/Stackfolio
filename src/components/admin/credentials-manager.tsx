"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Award, Loader, MessageSquareQuote, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import {
  deleteCertificationAction,
  deleteTestimonialAction,
  saveCertificationAction,
  saveTestimonialAction,
} from "@/app/admin/credentials/actions";
import { FormField, fieldA11y } from "@/components/admin/form-field";
import { LangTabs, type FormLang } from "@/components/admin/lang-tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRunAction } from "@/hooks/use-run-action";
import { en } from "@/i18n/dictionaries/en";
import {
  certificationFormSchema,
  testimonialFormSchema,
  type CertificationFormValues,
  type TestimonialFormValues,
} from "@/lib/validations/credentials";
import type { Certification, Testimonial } from "@/types";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Editing<T> = { mode: "closed" } | { mode: "create" } | { mode: "edit"; item: T };

interface CredentialsManagerProps {
  certifications: Certification[];
  testimonials: Testimonial[];
}

export function CredentialsManager({
  certifications,
  testimonials,
}: CredentialsManagerProps) {
  const [certDialog, setCertDialog] = useState<Editing<Certification>>({ mode: "closed" });
  const [testDialog, setTestDialog] = useState<Editing<Testimonial>>({ mode: "closed" });
  const [certToDelete, setCertToDelete] = useState<Certification | null>(null);
  const [testToDelete, setTestToDelete] = useState<Testimonial | null>(null);
  const { run, isPending } = useRunAction();

  return (
    <div className="space-y-12">
      {/* ----------------------------- certifications ----------------------------- */}
      <section aria-labelledby="certs-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="certs-heading" className="text-lg font-semibold">
              Certifications
            </h2>
            <p className="text-sm text-muted-foreground">
              Courses and credentials. Shown on the About page, newest first.
            </p>
          </div>
          <Button onClick={() => setCertDialog({ mode: "create" })}>
            <Plus aria-hidden="true" />
            Add certification
          </Button>
        </div>

        {certifications.length === 0 ? (
          <EmptyBox icon={<Award className="size-8" aria-hidden="true" />} text="No certifications yet." />
        ) : (
          <ul className="space-y-3">
            {certifications.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="break-words font-medium">{item.name}</p>
                  <p className="break-words text-sm text-muted-foreground">
                    {[item.issuer, item.issued_month ? `${en.months[item.issued_month - 1]} ${item.issued_year}` : item.issued_year]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <RowButtons
                  label={item.name}
                  onEdit={() => setCertDialog({ mode: "edit", item })}
                  onDelete={() => setCertToDelete(item)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ----------------------------- testimonials ----------------------------- */}
      <section aria-labelledby="reviews-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="reviews-heading" className="text-lg font-semibold">
              Testimonials
            </h2>
            <p className="text-sm text-muted-foreground">
              Short quotes from people you worked with. Shown on the home page.
              Only add quotes you have permission to publish.
            </p>
          </div>
          <Button onClick={() => setTestDialog({ mode: "create" })}>
            <Plus aria-hidden="true" />
            Add testimonial
          </Button>
        </div>

        {testimonials.length === 0 ? (
          <EmptyBox
            icon={<MessageSquareQuote className="size-8" aria-hidden="true" />}
            text="No testimonials yet. The section stays hidden until you add one."
          />
        ) : (
          <ul className="space-y-3">
            {testimonials.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="line-clamp-2 break-words text-sm">{item.quote}</p>
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {item.author}
                    {item.role ? ` · ${item.role}` : ""} · order {item.sort_order}
                  </p>
                </div>
                <RowButtons
                  label={item.author}
                  onEdit={() => setTestDialog({ mode: "edit", item })}
                  onDelete={() => setTestToDelete(item)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ----------------------------- dialogs ----------------------------- */}
      <Dialog
        open={certDialog.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) setCertDialog({ mode: "closed" });
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          {certDialog.mode !== "closed" ? (
            <CertificationForm
              key={certDialog.mode === "edit" ? certDialog.item.id : "new"}
              item={certDialog.mode === "edit" ? certDialog.item : undefined}
              onDone={() => setCertDialog({ mode: "closed" })}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={testDialog.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) setTestDialog({ mode: "closed" });
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          {testDialog.mode !== "closed" ? (
            <TestimonialForm
              key={testDialog.mode === "edit" ? testDialog.item.id : "new"}
              item={testDialog.mode === "edit" ? testDialog.item : undefined}
              onDone={() => setTestDialog({ mode: "closed" })}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={certToDelete !== null}
        title="Delete this certification?"
        detail={certToDelete?.name}
        disabled={isPending}
        onCancel={() => setCertToDelete(null)}
        onConfirm={() => {
          if (certToDelete) run(() => deleteCertificationAction(certToDelete.id));
        }}
      />
      <ConfirmDelete
        open={testToDelete !== null}
        title="Delete this testimonial?"
        detail={testToDelete?.author}
        disabled={isPending}
        onCancel={() => setTestToDelete(null)}
        onConfirm={() => {
          if (testToDelete) run(() => deleteTestimonialAction(testToDelete.id));
        }}
      />
    </div>
  );
}

function EmptyBox({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-10 text-center text-muted-foreground">
      {icon}
      <p className="max-w-sm text-sm">{text}</p>
    </div>
  );
}

function RowButtons({
  label,
  onEdit,
  onDelete,
}: {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex shrink-0">
      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${label}`} onClick={onEdit}>
        <Pencil />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${label}`} onClick={onDelete}>
        <Trash2 className="text-destructive" />
      </Button>
    </div>
  );
}

function ConfirmDelete({
  open,
  title,
  detail,
  disabled,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  detail?: string;
  disabled: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            &quot;{detail}&quot; will be removed from your site. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={disabled}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={onConfirm}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CertificationForm({ item, onDone }: { item?: Certification; onDone: () => void }) {
  const [lang, setLang] = useState<FormLang>("en");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CertificationFormValues>({
    resolver: zodResolver(certificationFormSchema),
    defaultValues: {
      name: item?.name ?? "",
      name_th: item?.name_th ?? "",
      issuer: item?.issuer ?? "",
      issuer_th: item?.issuer_th ?? "",
      issued_year: item ? String(item.issued_year) : "",
      issued_month: item?.issued_month ? String(item.issued_month) : "",
      credential_url: item?.credential_url ?? "",
    },
  });

  async function onSubmit(values: CertificationFormValues) {
    const result = await saveCertificationAction(item?.id ?? null, values);
    if (result.ok) {
      toast.success(result.message ?? "Saved.");
      onDone();
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
      setError(field as FieldPath<CertificationFormValues>, { message: messages[0] });
    }
    if (!result.fieldErrors) toast.error(result.error);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle>{item ? "Edit certification" : "Add certification"}</DialogTitle>
        <DialogDescription>Courses, exams or credentials you earned.</DialogDescription>
      </DialogHeader>

      <div className="flex justify-end">
        <LangTabs
          value={lang}
          onChange={setLang}
          errors={{ en: Boolean(errors.name), th: Boolean(errors.name_th) }}
        />
      </div>

      <div hidden={lang !== "en"} className="space-y-5">
        <FormField id="cert-name" label="Name" required error={errors.name?.message}>
          <Input maxLength={160} autoFocus {...fieldA11y("cert-name", errors.name?.message)} {...register("name")} />
        </FormField>
        <FormField id="cert-issuer" label="Issuer" error={errors.issuer?.message}>
          <Input maxLength={120} {...fieldA11y("cert-issuer", errors.issuer?.message)} {...register("issuer")} />
        </FormField>
      </div>
      <div hidden={lang !== "th"} className="space-y-5">
        <FormField id="cert-name-th" label="ชื่อ (ไทย)" error={errors.name_th?.message}>
          <Input maxLength={160} lang="th" {...fieldA11y("cert-name-th", errors.name_th?.message)} {...register("name_th")} />
        </FormField>
        <FormField id="cert-issuer-th" label="ผู้ออกใบรับรอง (ไทย)" error={errors.issuer_th?.message}>
          <Input maxLength={120} lang="th" {...fieldA11y("cert-issuer-th", errors.issuer_th?.message)} {...register("issuer_th")} />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField id="cert-year" label="Year" required error={errors.issued_year?.message}>
          <Input inputMode="numeric" maxLength={4} placeholder="2024" {...fieldA11y("cert-year", errors.issued_year?.message)} {...register("issued_year")} />
        </FormField>
        <FormField id="cert-month" label="Month (optional)" error={errors.issued_month?.message}>
          <select {...fieldA11y("cert-month", errors.issued_month?.message)} {...register("issued_month")} className={selectClass}>
            <option value="">—</option>
            {en.months.map((name, index) => (
              <option key={name} value={String(index + 1)}>
                {name}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField id="cert-url" label="Credential link (optional)" error={errors.credential_url?.message}>
        <Input type="url" inputMode="url" placeholder="https://" {...fieldA11y("cert-url", errors.credential_url?.message)} {...register("credential_url")} />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader className="animate-spin" aria-hidden="true" /> : null}
          {item ? "Save changes" : "Add certification"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function TestimonialForm({ item, onDone }: { item?: Testimonial; onDone: () => void }) {
  const [lang, setLang] = useState<FormLang>("en");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TestimonialFormValues>({
    resolver: zodResolver(testimonialFormSchema),
    defaultValues: {
      quote: item?.quote ?? "",
      quote_th: item?.quote_th ?? "",
      author: item?.author ?? "",
      author_th: item?.author_th ?? "",
      role: item?.role ?? "",
      role_th: item?.role_th ?? "",
      sort_order: String(item?.sort_order ?? 0),
    },
  });

  async function onSubmit(values: TestimonialFormValues) {
    const result = await saveTestimonialAction(item?.id ?? null, values);
    if (result.ok) {
      toast.success(result.message ?? "Saved.");
      onDone();
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
      setError(field as FieldPath<TestimonialFormValues>, { message: messages[0] });
    }
    if (!result.fieldErrors) toast.error(result.error);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle>{item ? "Edit testimonial" : "Add testimonial"}</DialogTitle>
        <DialogDescription>
          Only publish quotes you have permission to use.
        </DialogDescription>
      </DialogHeader>

      <div className="flex justify-end">
        <LangTabs
          value={lang}
          onChange={setLang}
          errors={{
            en: Boolean(errors.quote || errors.author || errors.role),
            th: Boolean(errors.quote_th || errors.author_th || errors.role_th),
          }}
        />
      </div>

      <div hidden={lang !== "en"} className="space-y-5">
        <FormField id="t-quote" label="Quote" required error={errors.quote?.message}>
          <Textarea rows={4} maxLength={800} autoFocus {...fieldA11y("t-quote", errors.quote?.message)} {...register("quote")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="t-author" label="Author" required error={errors.author?.message}>
            <Input maxLength={100} {...fieldA11y("t-author", errors.author?.message)} {...register("author")} />
          </FormField>
          <FormField id="t-role" label="Role / company" error={errors.role?.message}>
            <Input maxLength={120} {...fieldA11y("t-role", errors.role?.message)} {...register("role")} />
          </FormField>
        </div>
      </div>
      <div hidden={lang !== "th"} className="space-y-5">
        <FormField id="t-quote-th" label="ข้อความ (ไทย)" error={errors.quote_th?.message}>
          <Textarea rows={4} maxLength={800} lang="th" {...fieldA11y("t-quote-th", errors.quote_th?.message)} {...register("quote_th")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="t-author-th" label="ชื่อผู้พูด (ไทย)" error={errors.author_th?.message}>
            <Input maxLength={100} lang="th" {...fieldA11y("t-author-th", errors.author_th?.message)} {...register("author_th")} />
          </FormField>
          <FormField id="t-role-th" label="ตำแหน่ง / บริษัท (ไทย)" error={errors.role_th?.message}>
            <Input maxLength={120} lang="th" {...fieldA11y("t-role-th", errors.role_th?.message)} {...register("role_th")} />
          </FormField>
        </div>
      </div>

      <FormField id="t-order" label="Order" error={errors.sort_order?.message} hint="Lower numbers appear first.">
        <Input inputMode="numeric" {...fieldA11y("t-order", errors.sort_order?.message, "Lower numbers appear first.")} {...register("sort_order")} />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader className="animate-spin" aria-hidden="true" /> : null}
          {item ? "Save changes" : "Add testimonial"}
        </Button>
      </DialogFooter>
    </form>
  );
}
