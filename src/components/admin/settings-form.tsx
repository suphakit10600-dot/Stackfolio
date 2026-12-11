"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type FieldPath,
} from "react-hook-form";
import { toast } from "sonner";
import { saveProfileAction } from "@/app/admin/settings/actions";
import { FormField, fieldA11y } from "@/components/admin/form-field";
import { SingleImageField } from "@/components/admin/image-uploader";
import { LangTabs, type FormLang } from "@/components/admin/lang-tabs";
import { ResumeField } from "@/components/admin/resume-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_SOCIAL_LINKS,
  profileFormSchema,
  type ProfileFormValues,
} from "@/lib/validations/profile";
import type { Profile } from "@/types";

export function SettingsForm({ profile }: { profile: Profile }) {
  const [lang, setLang] = useState<FormLang>("en");

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      full_name: profile.full_name,
      full_name_th: profile.full_name_th,
      job_title: profile.job_title,
      job_title_th: profile.job_title_th,
      bio: profile.bio,
      bio_th: profile.bio_th,
      avatar_url: profile.avatar_url ?? "",
      email: profile.email ?? "",
      github_url: profile.github_url ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      resume_url: profile.resume_url ?? "",
      resume_url_th: profile.resume_url_th ?? "",
      social_links: profile.social_links,
    },
  });
  const resumeUrl = useWatch({ control, name: "resume_url" }) ?? "";
  const resumeUrlTh = useWatch({ control, name: "resume_url_th" }) ?? "";

  const socialLinks = useFieldArray({ control, name: "social_links" });
  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const bioLength = (useWatch({ control, name: "bio" }) ?? "").length;
  const bioThLength = (useWatch({ control, name: "bio_th" }) ?? "").length;

  async function onSubmit(values: ProfileFormValues) {
    const result = await saveProfileAction(values);
    if (result.ok) {
      toast.success(result.message ?? "Saved.");
      reset(values);
      return;
    }

    for (const [path, messages] of Object.entries(result.fieldErrors ?? {})) {
      setError(path as FieldPath<ProfileFormValues>, { message: messages[0] });
    }
    toast.error(result.error);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () =>
        toast.error("Please fix the highlighted fields."),
      )}
      noValidate
      className="max-w-3xl space-y-10"
    >
      <fieldset className="space-y-6">
        <legend className="mb-2 font-mono text-sm text-primary">Profile</legend>

        <Controller
          control={control}
          name="avatar_url"
          render={({ field }) => (
            <div className="space-y-2">
              <p className="text-sm font-medium">Profile image</p>
              <SingleImageField
                id="avatar"
                label="Profile image"
                value={field.value}
                onChange={field.onChange}
                folder="avatars"
                aspectClass="aspect-square"
                hint="Square images work best."
                invalid={Boolean(errors.avatar_url)}
              />
              {errors.avatar_url?.message ? (
                <p role="alert" className="text-xs text-destructive">
                  {errors.avatar_url.message}
                </p>
              ) : null}
            </div>
          )}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Visitors see the Thai version only when it is filled in.
          </p>
          <LangTabs
            value={lang}
            onChange={setLang}
            errors={{
              en: Boolean(errors.full_name || errors.job_title || errors.bio),
              th: Boolean(errors.full_name_th || errors.job_title_th || errors.bio_th),
            }}
          />
        </div>

        <div hidden={lang !== "en"} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <FormField id="full_name" label="Name" required error={errors.full_name?.message}>
              <Input
                maxLength={120}
                autoComplete="name"
                {...fieldA11y("full_name", errors.full_name?.message)}
                {...register("full_name")}
              />
            </FormField>
            <FormField id="job_title" label="Job title" error={errors.job_title?.message}>
              <Input
                maxLength={120}
                placeholder="Full-stack Developer"
                {...fieldA11y("job_title", errors.job_title?.message)}
                {...register("job_title")}
              />
            </FormField>
          </div>

          <FormField
            id="bio"
            label="Biography"
            error={errors.bio?.message}
            hint={`${bioLength} / 4000. Separate paragraphs with a blank line.`}
          >
            <Textarea
              rows={8}
              maxLength={4000}
              {...fieldA11y(
                "bio",
                errors.bio?.message,
                `${bioLength} / 4000. Separate paragraphs with a blank line.`,
              )}
              {...register("bio")}
            />
          </FormField>
        </div>

        <div hidden={lang !== "th"} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <FormField id="full_name_th" label="ชื่อ (ไทย)" error={errors.full_name_th?.message}>
              <Input
                maxLength={120}
                lang="th"
                {...fieldA11y("full_name_th", errors.full_name_th?.message)}
                {...register("full_name_th")}
              />
            </FormField>
            <FormField
              id="job_title_th"
              label="ตำแหน่งงาน (ไทย)"
              error={errors.job_title_th?.message}
            >
              <Input
                maxLength={120}
                lang="th"
                {...fieldA11y("job_title_th", errors.job_title_th?.message)}
                {...register("job_title_th")}
              />
            </FormField>
          </div>

          <FormField
            id="bio_th"
            label="ประวัติโดยย่อ (ไทย)"
            error={errors.bio_th?.message}
            hint={`${bioThLength} / 4000. เว้นบรรทัดว่างเพื่อแบ่งย่อหน้า`}
          >
            <Textarea
              rows={8}
              maxLength={4000}
              lang="th"
              {...fieldA11y(
                "bio_th",
                errors.bio_th?.message,
                `${bioThLength} / 4000. เว้นบรรทัดว่างเพื่อแบ่งย่อหน้า`,
              )}
              {...register("bio_th")}
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="mb-2 font-mono text-sm text-primary">Contact &amp; social</legend>

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField id="email" label="Email" error={errors.email?.message}>
            <Input
              type="email"
              autoComplete="email"
              {...fieldA11y("email", errors.email?.message)}
              {...register("email")}
            />
          </FormField>
          <FormField id="github_url" label="GitHub URL" error={errors.github_url?.message}>
            <Input
              type="url"
              inputMode="url"
              placeholder="https://github.com/username"
              {...fieldA11y("github_url", errors.github_url?.message)}
              {...register("github_url")}
            />
          </FormField>
          <FormField id="linkedin_url" label="LinkedIn URL" error={errors.linkedin_url?.message}>
            <Input
              type="url"
              inputMode="url"
              placeholder="https://linkedin.com/in/username"
              {...fieldA11y("linkedin_url", errors.linkedin_url?.message)}
              {...register("linkedin_url")}
            />
          </FormField>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <ResumeField
            id="resume_url"
            label="CV / Resume (English)"
            registration={register("resume_url")}
            error={errors.resume_url?.message}
            value={resumeUrl}
            onUploaded={(url) =>
              setValue("resume_url", url, { shouldDirty: true, shouldValidate: true })
            }
          />
          <ResumeField
            id="resume_url_th"
            label="CV / เรซูเม่ (ไทย)"
            registration={register("resume_url_th")}
            error={errors.resume_url_th?.message}
            value={resumeUrlTh}
            onUploaded={(url) =>
              setValue("resume_url_th", url, { shouldDirty: true, shouldValidate: true })
            }
          />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium">Other social links</p>
          {socialLinks.fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              None yet. Add X, YouTube, a blog or anything else.
            </p>
          ) : null}
          {socialLinks.fields.map((item, index) => {
            const rowErrors = errors.social_links?.[index];
            return (
              <div
                key={item.id}
                className="grid grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[10rem_1fr_auto]"
              >
                <FormField
                  id={`social-label-${index}`}
                  label="Label"
                  error={rowErrors?.label?.message}
                  className="col-span-2 sm:col-span-1"
                >
                  <Input
                    maxLength={30}
                    placeholder="X"
                    {...fieldA11y(`social-label-${index}`, rowErrors?.label?.message)}
                    {...register(`social_links.${index}.label`)}
                  />
                </FormField>
                <FormField
                  id={`social-url-${index}`}
                  label="URL"
                  error={rowErrors?.url?.message}
                >
                  <Input
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    {...fieldA11y(`social-url-${index}`, rowErrors?.url?.message)}
                    {...register(`social_links.${index}.url`)}
                  />
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-[1.65rem]"
                  aria-label={`Remove social link ${index + 1}`}
                  onClick={() => socialLinks.remove(index)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            );
          })}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={socialLinks.fields.length >= MAX_SOCIAL_LINKS}
            onClick={() => socialLinks.append({ label: "", url: "" })}
          >
            <Plus aria-hidden="true" />
            Add link
          </Button>
        </div>
      </fieldset>

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border border-border bg-card/90 p-3 backdrop-blur">
        {isDirty ? (
          <span className="text-sm text-muted-foreground">Unsaved changes</span>
        ) : null}
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? (
            <Loader className="animate-spin" aria-hidden="true" />
          ) : (
            <Save aria-hidden="true" />
          )}
          Save settings
        </Button>
      </div>
    </form>
  );
}
