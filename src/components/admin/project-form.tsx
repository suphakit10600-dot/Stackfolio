"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, EyeOff, Loader, Save, Wand2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type FieldPath,
} from "react-hook-form";
import { toast } from "sonner";
import { saveProjectAction } from "@/app/admin/projects/actions";
import { FormField, fieldA11y } from "@/components/admin/form-field";
import { GalleryField, SingleImageField } from "@/components/admin/image-uploader";
import { LangTabs, type FormLang } from "@/components/admin/lang-tabs";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { StatusBadge } from "@/components/admin/status-badge";
import { TechnologyPicker } from "@/components/admin/technology-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/utils";
import {
  MAX_GALLERY_IMAGES,
  PROJECT_STAGES,
  projectFormSchema,
  type ProjectFormValues,
} from "@/lib/validations/project";
import type {
  ProjectStatus,
  ProjectWithTechnologies,
  SkillCategory,
  Technology,
} from "@/types";

const STAGE_LABELS: Record<(typeof PROJECT_STAGES)[number], string> = {
  planned: "Planned (วางแผน)",
  in_progress: "In development (กำลังพัฒนา)",
  completed: "Completed (เสร็จสมบูรณ์)",
};

/** Starting structure for new projects; matches the public detail page. */
const NEW_PROJECT_CONTENT =
  "<h2>Objectives</h2><p></p><h2>Features</h2><ul><li><p></p></li></ul><h2>Challenges &amp; Solutions</h2><p></p>";

interface ProjectFormProps {
  project?: ProjectWithTechnologies;
  technologies: Technology[];
  categories: SkillCategory[];
}

export function ProjectForm({ project, technologies, categories }: ProjectFormProps) {
  const router = useRouter();
  const isEditing = Boolean(project);
  // Existing slugs are public URLs, so they never change unless edited by hand.
  const [slugManual, setSlugManual] = useState(isEditing);
  const [submittingStatus, setSubmittingStatus] = useState<ProjectStatus | null>(null);
  const [lang, setLang] = useState<FormLang>("en");

  const defaultValues: ProjectFormValues = {
    title: project?.title ?? "",
    title_th: project?.title_th ?? "",
    slug: project?.slug ?? "",
    description: project?.description ?? "",
    description_th: project?.description_th ?? "",
    content: project?.content ?? NEW_PROJECT_CONTENT,
    content_th: project?.content_th ?? "",
    stage: project?.stage ?? "completed",
    thumbnail_url: project?.thumbnail_url ?? "",
    gallery: project?.gallery ?? [],
    github_url: project?.github_url ?? "",
    demo_url: project?.demo_url ?? "",
    technology_ids: project?.technologies.map((tech) => tech.id) ?? [],
    featured: project?.featured ?? false,
    status: project?.status ?? "draft",
  };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    getValues,
    formState: { errors, isDirty },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues,
  });

  const status = useWatch({ control, name: "status" });
  const description = useWatch({ control, name: "description" });
  const descriptionTh = useWatch({ control, name: "description_th" });
  const titleField = register("title");

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function save(nextStatus: ProjectStatus) {
    setSubmittingStatus(nextStatus);
    void handleSubmit(
      async (values) => {
        const payload = { ...values, status: nextStatus };
        const result = await saveProjectAction(project?.id ?? null, payload);

        if (result.ok) {
          toast.success(result.message ?? "Saved.");
          if (!project && result.data) {
            router.replace(`/admin/projects/${result.data.id}/edit`);
          } else {
            reset(payload);
          }
          return;
        }

        for (const [path, messages] of Object.entries(result.fieldErrors ?? {})) {
          const field = path.split(".")[0] as FieldPath<ProjectFormValues>;
          setError(field, { message: messages[0] });
        }
        toast.error(result.error);
      },
      () => toast.error("Please fix the highlighted fields."),
    )().finally(() => setSubmittingStatus(null));
  }

  const busy = submittingStatus !== null;
  const published = status === "published";

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(status);
      }}
      className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="min-w-0 space-y-6">
        <Link
          href="/admin/projects"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to projects
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Write both versions. Visitors see Thai only when it is filled in.
          </p>
          <LangTabs
            value={lang}
            onChange={setLang}
            errors={{
              en: Boolean(errors.title || errors.description || errors.content),
              th: Boolean(
                errors.title_th || errors.description_th || errors.content_th,
              ),
            }}
          />
        </div>

        <div hidden={lang !== "en"}>
          <FormField id="title" label="Title" required error={errors.title?.message}>
            <Input
              maxLength={120}
              placeholder="My awesome project"
              {...fieldA11y("title", errors.title?.message)}
              {...titleField}
              onChange={(event) => {
                void titleField.onChange(event);
                if (!slugManual) {
                  setValue("slug", slugify(event.target.value), {
                    shouldDirty: true,
                    shouldValidate: Boolean(errors.slug),
                  });
                }
              }}
            />
          </FormField>
        </div>
        <div hidden={lang !== "th"}>
          <FormField
            id="title_th"
            label="ชื่อโปรเจกต์ (ไทย)"
            error={errors.title_th?.message}
          >
            <Input
              maxLength={120}
              lang="th"
              {...fieldA11y("title_th", errors.title_th?.message)}
              {...register("title_th")}
            />
          </FormField>
        </div>

        <FormField
          id="slug"
          label="Slug"
          required
          error={errors.slug?.message}
          hint="Used in the project's public URL: /projects/your-slug"
        >
          <div className="flex gap-2">
            <Input
              className="font-mono"
              maxLength={80}
              {...fieldA11y(
                "slug",
                errors.slug?.message,
                "Used in the project's public URL: /projects/your-slug",
              )}
              {...register("slug", {
                onChange: () => setSlugManual(true),
              })}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Generate slug from title"
              title="Generate slug from title"
              onClick={() => {
                setValue("slug", slugify(getValues("title")), {
                  shouldDirty: true,
                  shouldValidate: true,
                });
                setSlugManual(false);
              }}
            >
              <Wand2 />
            </Button>
          </div>
        </FormField>

        <div hidden={lang !== "en"} className="space-y-6">
          <FormField
            id="description"
            label="Short description"
            error={errors.description?.message}
            hint={`${description.length} / 500. Shown on project cards and in search results.`}
          >
            <Textarea
              rows={3}
              maxLength={500}
              {...fieldA11y(
                "description",
                errors.description?.message,
                `${description.length} / 500. Shown on project cards and in search results.`,
              )}
              {...register("description")}
            />
          </FormField>

          <FormField id="content" label="Content" error={errors.content?.message}>
            <Controller
              control={control}
              name="content"
              render={({ field }) => (
                <RichTextEditor
                  id="content"
                  label="Project content (English)"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={Boolean(errors.content)}
                  describedBy={errors.content ? "content-error" : undefined}
                />
              )}
            />
          </FormField>
        </div>

        <div hidden={lang !== "th"} className="space-y-6">
          <FormField
            id="description_th"
            label="คำอธิบายสั้น (ไทย)"
            error={errors.description_th?.message}
            hint={`${descriptionTh.length} / 500`}
          >
            <Textarea
              rows={3}
              maxLength={500}
              lang="th"
              {...fieldA11y(
                "description_th",
                errors.description_th?.message,
                `${descriptionTh.length} / 500`,
              )}
              {...register("description_th")}
            />
          </FormField>

          <FormField
            id="content_th"
            label="เนื้อหา (ไทย)"
            error={errors.content_th?.message}
          >
            <Controller
              control={control}
              name="content_th"
              render={({ field }) => (
                <RichTextEditor
                  id="content_th"
                  label="Project content (Thai)"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={Boolean(errors.content_th)}
                  describedBy={errors.content_th ? "content_th-error" : undefined}
                />
              )}
            />
          </FormField>
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
        <section
          aria-labelledby="publish-heading"
          className="space-y-4 rounded-xl border border-border bg-card p-4"
        >
          <div className="flex items-center justify-between">
            <h2 id="publish-heading" className="text-sm font-semibold">
              Publish
            </h2>
            <StatusBadge status={status} />
          </div>

          <div className="flex flex-col gap-2">
            {published ? (
              <>
                <Button type="button" disabled={busy} onClick={() => save("published")}>
                  {submittingStatus === "published" ? (
                    <Loader className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  Update
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => save("draft")}
                >
                  {submittingStatus === "draft" ? (
                    <Loader className="animate-spin" aria-hidden="true" />
                  ) : (
                    <EyeOff aria-hidden="true" />
                  )}
                  Unpublish (save as draft)
                </Button>
              </>
            ) : (
              <>
                <Button type="button" disabled={busy} onClick={() => save("published")}>
                  {submittingStatus === "published" ? (
                    <Loader className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                  Publish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => save("draft")}
                >
                  {submittingStatus === "draft" ? (
                    <Loader className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  Save draft
                </Button>
              </>
            )}
          </div>

          <Controller
            control={control}
            name="featured"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                <label htmlFor="featured" className="text-sm">
                  Featured project
                  <span className="block text-xs text-muted-foreground">
                    Highlighted on the home and projects pages.
                  </span>
                </label>
                <Switch
                  id="featured"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </div>
            )}
          />
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <FormField
            id="stage"
            label="Development stage"
            hint="Shown as a badge on the project card (hidden when completed)."
            error={errors.stage?.message}
          >
            <select
              {...fieldA11y(
                "stage",
                errors.stage?.message,
                "Shown as a badge on the project card (hidden when completed).",
              )}
              {...register("stage")}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {PROJECT_STAGES.map((value) => (
                <option key={value} value={value}>
                  {STAGE_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold">Thumbnail</h2>
          <Controller
            control={control}
            name="thumbnail_url"
            render={({ field }) => (
              <SingleImageField
                id="thumbnail"
                label="Thumbnail"
                value={field.value}
                onChange={field.onChange}
                folder="thumbnails"
                hint="Cover shown on cards and at the top of the project page (16:9 works best). If empty, the first gallery image is used."
                invalid={Boolean(errors.thumbnail_url)}
              />
            )}
          />
          {errors.thumbnail_url?.message ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.thumbnail_url.message}
            </p>
          ) : null}
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div>
            <h2 className="text-sm font-semibold">Gallery</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Extra screenshots shown on the project page (click to enlarge).
              You can also insert images inside the content with the editor&apos;s
              image button.
            </p>
          </div>
          <Controller
            control={control}
            name="gallery"
            render={({ field }) => (
              <GalleryField
                id="gallery"
                value={field.value}
                onChange={field.onChange}
                max={MAX_GALLERY_IMAGES}
              />
            )}
          />
          {errors.gallery?.message ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.gallery.message}
            </p>
          ) : null}
        </section>

        <section
          aria-labelledby="tech-heading"
          className="space-y-3 rounded-xl border border-border bg-card p-4"
        >
          <div>
            <h2 id="tech-heading" className="text-sm font-semibold">
              Tech stack
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Pick the languages, databases and tools used. They appear grouped
              on the project card and page. Missing one? Add it below.
            </p>
          </div>
          <Controller
            control={control}
            name="technology_ids"
            render={({ field }) => (
              <TechnologyPicker
                technologies={technologies}
                categories={categories}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold">Links</h2>
          <FormField id="github_url" label="GitHub URL" error={errors.github_url?.message}>
            <Input
              type="url"
              inputMode="url"
              placeholder="https://github.com/you/repo"
              {...fieldA11y("github_url", errors.github_url?.message)}
              {...register("github_url")}
            />
          </FormField>
          <FormField id="demo_url" label="Live demo URL" error={errors.demo_url?.message}>
            <Input
              type="url"
              inputMode="url"
              placeholder="https://example.com"
              {...fieldA11y("demo_url", errors.demo_url?.message)}
              {...register("demo_url")}
            />
          </FormField>
        </section>
      </aside>
    </form>
  );
}
