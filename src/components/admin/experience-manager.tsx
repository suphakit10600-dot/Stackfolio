"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, Loader, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type FieldPath,
  type UseFormRegisterReturn,
} from "react-hook-form";
import { toast } from "sonner";
import {
  deleteExperienceAction,
  saveExperienceAction,
} from "@/app/admin/experience/actions";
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
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useRunAction } from "@/hooks/use-run-action";
import { en } from "@/i18n/dictionaries/en";
import { formatPeriod } from "@/i18n/localize";
import {
  EXPERIENCE_KINDS,
  experienceFormSchema,
  type ExperienceFormValues,
} from "@/lib/validations/experience";
import type { Experience } from "@/types";

const KIND_LABELS = {
  work: "Work (ทำงาน)",
  education: "Education (การศึกษา)",
  project: "Project (โปรเจกต์)",
  other: "Other (อื่นๆ)",
} as const;

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

type DialogState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; experience: Experience };

export function ExperienceManager({ experiences }: { experiences: Experience[] }) {
  const [dialog, setDialog] = useState<DialogState>({ mode: "closed" });
  const [toDelete, setToDelete] = useState<Experience | null>(null);
  const { run, isPending } = useRunAction();

  return (
    <>
      <div className="mb-6 flex justify-end">
        <Button onClick={() => setDialog({ mode: "create" })}>
          <Plus aria-hidden="true" />
          Add experience
        </Button>
      </div>

      {experiences.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <Briefcase className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">No experience yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Add jobs, studies or milestones. They appear as a timeline on the
            home and about pages, newest first.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {experiences.map((experience) => (
            <li
              key={experience.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-sm text-primary">
                    {formatPeriod(experience, en)}
                  </p>
                  <Badge variant="outline" className="text-xs">
                    {en.experience.kinds[experience.kind]}
                  </Badge>
                </div>
                <p className="mt-1 break-words font-medium">{experience.role}</p>
                {experience.organization ? (
                  <p className="break-words text-sm text-muted-foreground">
                    {experience.organization}
                  </p>
                ) : null}
                {experience.role_th ? (
                  <p className="mt-1 break-words text-xs text-muted-foreground">
                    TH: {experience.role_th}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${experience.role}`}
                  onClick={() => setDialog({ mode: "edit", experience })}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${experience.role}`}
                  onClick={() => setToDelete(experience)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={dialog.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) setDialog({ mode: "closed" });
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          {dialog.mode !== "closed" ? (
            <ExperienceForm
              key={dialog.mode === "edit" ? dialog.experience.id : "new"}
              experience={dialog.mode === "edit" ? dialog.experience : undefined}
              onDone={() => setDialog({ mode: "closed" })}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{toDelete?.role}&quot; will be removed from your timeline. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (toDelete) run(() => deleteExperienceAction(toDelete.id));
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function MonthSelect({
  id,
  label,
  error,
  registration,
}: {
  id: string;
  label: string;
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <FormField id={id} label={label} error={error}>
      <select {...fieldA11y(id, error)} {...registration} className={selectClass}>
        <option value="">—</option>
        {en.months.map((name, index) => (
          <option key={name} value={String(index + 1)}>
            {name}
          </option>
        ))}
      </select>
    </FormField>
  );
}

function ExperienceForm({
  experience,
  onDone,
}: {
  experience?: Experience;
  onDone: () => void;
}) {
  const [lang, setLang] = useState<FormLang>("en");

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceFormSchema),
    defaultValues: {
      kind: experience?.kind ?? "work",
      role: experience?.role ?? "",
      role_th: experience?.role_th ?? "",
      organization: experience?.organization ?? "",
      organization_th: experience?.organization_th ?? "",
      description: experience?.description ?? "",
      description_th: experience?.description_th ?? "",
      start_year: experience ? String(experience.start_year) : "",
      start_month: experience?.start_month ? String(experience.start_month) : "",
      is_current: experience ? experience.end_year === null : false,
      end_year: experience?.end_year ? String(experience.end_year) : "",
      end_month: experience?.end_month ? String(experience.end_month) : "",
    },
  });

  const isCurrent = useWatch({ control, name: "is_current" });

  async function onSubmit(values: ExperienceFormValues) {
    const result = await saveExperienceAction(experience?.id ?? null, values);
    if (result.ok) {
      toast.success(result.message ?? "Saved.");
      onDone();
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
      setError(field as FieldPath<ExperienceFormValues>, { message: messages[0] });
    }
    if (!result.fieldErrors) toast.error(result.error);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle>{experience ? "Edit experience" : "Add experience"}</DialogTitle>
        <DialogDescription>
          Shown on a timeline, newest first. Leave &quot;Ongoing&quot; on for
          something you still do.
        </DialogDescription>
      </DialogHeader>

      <FormField id="exp-kind" label="Type" error={errors.kind?.message}>
        <select
          {...fieldA11y("exp-kind", errors.kind?.message)}
          {...register("kind")}
          className={selectClass}
        >
          {EXPERIENCE_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_LABELS[kind]}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField
          id="exp-start-year"
          label="Start year"
          required
          error={errors.start_year?.message}
        >
          <Input
            inputMode="numeric"
            maxLength={4}
            placeholder="2022"
            {...fieldA11y("exp-start-year", errors.start_year?.message)}
            {...register("start_year")}
          />
        </FormField>
        <MonthSelect
          id="exp-start-month"
          label="Start month (optional)"
          error={errors.start_month?.message}
          registration={register("start_month")}
        />
      </div>

      <Controller
        control={control}
        name="is_current"
        render={({ field }) => (
          <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
            <label htmlFor="exp-current" className="text-sm">
              Ongoing
              <span className="block text-xs text-muted-foreground">
                Shows &quot;Present&quot; instead of an end date.
              </span>
            </label>
            <Switch
              id="exp-current"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          </div>
        )}
      />

      {!isCurrent ? (
        <div className="grid grid-cols-2 gap-4">
          <FormField
            id="exp-end-year"
            label="End year"
            required
            error={errors.end_year?.message}
          >
            <Input
              inputMode="numeric"
              maxLength={4}
              placeholder="2024"
              {...fieldA11y("exp-end-year", errors.end_year?.message)}
              {...register("end_year")}
            />
          </FormField>
          <MonthSelect
            id="exp-end-month"
            label="End month (optional)"
            error={errors.end_month?.message}
            registration={register("end_month")}
          />
        </div>
      ) : null}

      <div className="flex justify-end">
        <LangTabs
          value={lang}
          onChange={setLang}
          errors={{
            en: Boolean(errors.role || errors.description),
            th: Boolean(errors.role_th || errors.description_th),
          }}
        />
      </div>

      <div hidden={lang !== "en"} className="space-y-5">
        <FormField id="exp-role" label="Role / title" required error={errors.role?.message}>
          <Input
            maxLength={120}
            placeholder="Full-stack Developer"
            {...fieldA11y("exp-role", errors.role?.message)}
            {...register("role")}
          />
        </FormField>
        <FormField
          id="exp-org"
          label="Company / school"
          error={errors.organization?.message}
        >
          <Input
            maxLength={120}
            {...fieldA11y("exp-org", errors.organization?.message)}
            {...register("organization")}
          />
        </FormField>
        <FormField
          id="exp-description"
          label="What you did"
          error={errors.description?.message}
        >
          <Textarea
            rows={4}
            maxLength={2000}
            {...fieldA11y("exp-description", errors.description?.message)}
            {...register("description")}
          />
        </FormField>
      </div>

      <div hidden={lang !== "th"} className="space-y-5">
        <FormField id="exp-role-th" label="ตำแหน่ง (ไทย)" error={errors.role_th?.message}>
          <Input
            maxLength={120}
            lang="th"
            {...fieldA11y("exp-role-th", errors.role_th?.message)}
            {...register("role_th")}
          />
        </FormField>
        <FormField
          id="exp-org-th"
          label="บริษัท / สถานศึกษา (ไทย)"
          error={errors.organization_th?.message}
        >
          <Input
            maxLength={120}
            lang="th"
            {...fieldA11y("exp-org-th", errors.organization_th?.message)}
            {...register("organization_th")}
          />
        </FormField>
        <FormField
          id="exp-description-th"
          label="รายละเอียด (ไทย)"
          error={errors.description_th?.message}
        >
          <Textarea
            rows={4}
            maxLength={2000}
            lang="th"
            {...fieldA11y("exp-description-th", errors.description_th?.message)}
            {...register("description_th")}
          />
        </FormField>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader className="animate-spin" aria-hidden="true" /> : null}
          {experience ? "Save changes" : "Add experience"}
        </Button>
      </DialogFooter>
    </form>
  );
}
