"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Loader,
  Pencil,
  Plus,
  Tags,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import {
  deleteSkillCategoryAction,
  deleteTechnologyAction,
  moveSkillCategoryAction,
  saveSkillCategoryAction,
  saveTechnologyAction,
} from "@/app/admin/technologies/actions";
import { FormField, fieldA11y } from "@/components/admin/form-field";
import { PageHeader } from "@/components/admin/page-header";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRunAction } from "@/hooks/use-run-action";
import { TECH_ICONS, TECH_ICON_KEYS, TechIcon } from "@/lib/tech-icons";
import { cn, formatDate } from "@/lib/utils";
import {
  skillCategoryFormSchema,
  technologyFormSchema,
  type SkillCategoryFormValues,
  type TechnologyFormValues,
} from "@/lib/validations/technology";
import type { SkillCategory, TechnologyWithCount } from "@/types";

/** Route segment used for skills that have no category (see the [categoryId] page). */
const UNCATEGORIZED_SEGMENT = "other";

type TechDialog =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; technology: TechnologyWithCount };

/* ====================================================================== */
/* Overview: one card per category. Click a card to open its skill list.  */
/* ====================================================================== */

interface CategoriesOverviewProps {
  categories: SkillCategory[];
  technologies: TechnologyWithCount[];
}

export function CategoriesOverview({
  categories,
  technologies,
}: CategoriesOverviewProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { run, isPending } = useRunAction();

  const knownIds = new Set(categories.map((category) => category.id));
  const uncategorized = technologies.filter(
    (tech) => !tech.category_id || !knownIds.has(tech.category_id),
  );

  return (
    <>
      <PageHeader
        title="Skills"
        description={`${technologies.length} ${technologies.length === 1 ? "skill" : "skills"} in ${categories.length} ${categories.length === 1 ? "category" : "categories"}. Open a category to see and edit its skills.`}
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus aria-hidden="true" />
            Add category
          </Button>
        }
      />

      {categories.length === 0 && uncategorized.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <Tags className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">No categories yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Start with a category such as Languages, Backend, Frontend, Database
            or Tools, then add your skills to it.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category, index) => (
            <li key={category.id}>
              <CategoryCard
                href={`/admin/technologies/${category.id}`}
                title={category.name}
                subtitle={category.name_th}
                items={technologies.filter((tech) => tech.category_id === category.id)}
                position={index + 1}
                canMoveEarlier={index > 0}
                canMoveLater={index < categories.length - 1}
                disabled={isPending}
                onMove={(direction) =>
                  run(() => moveSkillCategoryAction(category.id, direction))
                }
              />
            </li>
          ))}
          {uncategorized.length > 0 ? (
            <li>
              <CategoryCard
                href={`/admin/technologies/${UNCATEGORIZED_SEGMENT}`}
                title="Other"
                subtitle="No category"
                items={uncategorized}
                dashed
              />
            </li>
          ) : null}
        </ul>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          {dialogOpen ? (
            <CategoryForm
              nextOrder={(categories.at(-1)?.sort_order ?? 0) + 10}
              onDone={() => setDialogOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CategoryCard({
  href,
  title,
  subtitle,
  items,
  dashed = false,
  position,
  canMoveEarlier = false,
  canMoveLater = false,
  disabled = false,
  onMove,
}: {
  href: string;
  title: string;
  subtitle: string;
  items: TechnologyWithCount[];
  dashed?: boolean;
  /** 1-based position on the site. Omit for the fixed "Other" card. */
  position?: number;
  canMoveEarlier?: boolean;
  canMoveLater?: boolean;
  disabled?: boolean;
  onMove?: (direction: "earlier" | "later") => void;
}) {
  const preview = items.slice(0, 6);
  const rest = items.length - preview.length;

  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-xl border bg-card",
        dashed ? "border-dashed border-border" : "border-border",
      )}
    >
      <CategoryCardLink
        href={href}
        title={title}
        subtitle={subtitle}
        items={items}
        preview={preview}
        rest={rest}
      />
      <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/30 px-3 py-1.5">
        {position !== undefined && onMove ? (
          <>
            <span className="text-xs text-muted-foreground">
              Position <span className="font-mono">{position}</span> on the site
            </span>
            <div className="flex">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Move ${title} earlier`}
                disabled={disabled || !canMoveEarlier}
                onClick={() => onMove("earlier")}
              >
                <ArrowLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Move ${title} later`}
                disabled={disabled || !canMoveLater}
                onClick={() => onMove("later")}
              >
                <ArrowRight />
              </Button>
            </div>
          </>
        ) : (
          <span className="py-1 text-xs text-muted-foreground">Always shown last</span>
        )}
      </div>
    </div>
  );
}

function CategoryCardLink({
  href,
  title,
  subtitle,
  items,
  preview,
  rest,
}: {
  href: string;
  title: string;
  subtitle: string;
  items: TechnologyWithCount[];
  preview: TechnologyWithCount[];
  rest: number;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-1 flex-col gap-4 p-5 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">{title}</h2>
          <p className="truncate text-sm text-muted-foreground" lang="th">
            {subtitle || "\u00A0"}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
          <span className="font-mono">{items.length}</span>
          <ChevronRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No skills yet. Open to add one.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" aria-label={`Skills in ${title}`}>
          {preview.map((tech) => (
            <li
              key={tech.id}
              className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 font-mono text-xs"
            >
              <TechIcon name={tech.icon} className="size-3.5" />
              {tech.name}
            </li>
          ))}
          {rest > 0 ? (
            <li className="inline-flex items-center px-1 py-1 text-xs text-muted-foreground">
              +{rest} more
            </li>
          ) : null}
        </ul>
      )}
    </Link>
  );
}

/* ====================================================================== */
/* Detail: the skill list of one category.                                */
/* ====================================================================== */

interface CategoryDetailProps {
  /** null = the "Other" bucket of uncategorized skills. */
  category: SkillCategory | null;
  categories: SkillCategory[];
  technologies: TechnologyWithCount[];
}

export function CategoryDetail({
  category,
  categories,
  technologies,
}: CategoryDetailProps) {
  const router = useRouter();
  const { run, isPending } = useRunAction();
  const [techDialog, setTechDialog] = useState<TechDialog>({ mode: "closed" });
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [techToDelete, setTechToDelete] = useState<TechnologyWithCount | null>(null);
  const [confirmCategoryDelete, setConfirmCategoryDelete] = useState(false);

  const title = category?.name ?? "Other";
  const skillCount = `${technologies.length} ${technologies.length === 1 ? "skill" : "skills"}`;

  return (
    <>
      <Link
        href="/admin/technologies"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All categories
      </Link>

      <PageHeader
        title={title}
        description={
          category
            ? `${category.name_th ? `${category.name_th} · ` : ""}${skillCount}`
            : `${skillCount} without a category. Open one and choose a category to move it.`
        }
        actions={
          category ? (
            <>
              <Button variant="outline" onClick={() => setCategoryDialogOpen(true)}>
                <Pencil aria-hidden="true" />
                Edit category
              </Button>
              <Button onClick={() => setTechDialog({ mode: "create" })}>
                <Plus aria-hidden="true" />
                Add skill
              </Button>
            </>
          ) : null
        }
      />

      {technologies.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <Tags className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">No skills in {title} yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Use &quot;Add skill&quot; to put the first one here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Skill</TableHead>
                <TableHead>Used in projects</TableHead>
                <TableHead className="hidden w-32 md:table-cell">Added</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {technologies.map((tech) => (
                <TableRow
                  key={tech.id}
                  className="cursor-pointer"
                  onClick={() => setTechDialog({ mode: "edit", technology: tech })}
                >
                  <TableCell>
                    <button
                      type="button"
                      className="flex items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Edit ${tech.name}`}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <TechIcon name={tech.icon} className="size-4" />
                      </span>
                      <span className="font-mono text-sm">{tech.name}</span>
                    </button>
                  </TableCell>
                  <TableCell className="max-w-xs text-sm text-muted-foreground">
                    <ProjectsUsing projects={tech.projects} />
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {formatDate(tech.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* ------------------------------ dialogs ------------------------------ */}
      <Dialog
        open={techDialog.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) setTechDialog({ mode: "closed" });
        }}
      >
        <DialogContent>
          {techDialog.mode !== "closed" ? (
            <TechnologyForm
              key={techDialog.mode === "edit" ? techDialog.technology.id : "new"}
              technology={techDialog.mode === "edit" ? techDialog.technology : undefined}
              defaultCategoryId={category?.id}
              categories={categories}
              onDone={() => setTechDialog({ mode: "closed" })}
              onRequestDelete={(technology) => {
                setTechDialog({ mode: "closed" });
                setTechToDelete(technology);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {category ? (
        <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
          <DialogContent>
            {categoryDialogOpen ? (
              <CategoryForm
                category={category}
                nextOrder={category.sort_order}
                onDone={() => setCategoryDialogOpen(false)}
                onRequestDelete={() => {
                  setCategoryDialogOpen(false);
                  setConfirmCategoryDelete(true);
                }}
              />
            ) : null}
          </DialogContent>
        </Dialog>
      ) : null}

      <AlertDialog
        open={techToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setTechToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {techToDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {techToDelete && techToDelete.project_count > 0
                ? `It will be removed from ${techToDelete.project_count} project${techToDelete.project_count === 1 ? "" : "s"}. `
                : ""}
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (techToDelete) run(() => deleteTechnologyAction(techToDelete.id));
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmCategoryDelete} onOpenChange={setConfirmCategoryDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category {category?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its {skillCount} are kept and move to &quot;Other&quot;. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (category) {
                  run(
                    () => deleteSkillCategoryAction(category.id),
                    () => router.push("/admin/technologies"),
                  );
                }
              }}
            >
              Delete category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ProjectsUsing({ projects }: { projects: { id: string; title: string }[] }) {
  if (projects.length === 0) return <span className="text-xs">Not used yet</span>;
  const shown = projects.slice(0, 3);
  const rest = projects.length - shown.length;
  return (
    <span className="line-clamp-2">
      {shown.map((project) => project.title).join(", ")}
      {rest > 0 ? ` +${rest} more` : ""}
    </span>
  );
}

/* ====================================================================== */
/* Forms                                                                  */
/* ====================================================================== */

function TechnologyForm({
  technology,
  defaultCategoryId,
  categories,
  onDone,
  onRequestDelete,
}: {
  technology?: TechnologyWithCount;
  defaultCategoryId?: string;
  categories: SkillCategory[];
  onDone: () => void;
  onRequestDelete: (technology: TechnologyWithCount) => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TechnologyFormValues>({
    resolver: zodResolver(technologyFormSchema),
    defaultValues: {
      name: technology?.name ?? "",
      icon: technology?.icon ?? "",
      category_id: technology?.category_id ?? defaultCategoryId ?? "",
    },
  });

  async function onSubmit(values: TechnologyFormValues) {
    const result = await saveTechnologyAction(technology?.id ?? null, values);
    if (result.ok) {
      toast.success(result.message ?? "Saved.");
      onDone();
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
      setError(field as FieldPath<TechnologyFormValues>, { message: messages[0] });
    }
    if (!result.fieldErrors) toast.error(result.error);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle>{technology ? "Edit skill" : "Add skill"}</DialogTitle>
        <DialogDescription>
          Change the category to move it to another group.
        </DialogDescription>
      </DialogHeader>

      <FormField id="tech-name" label="Name" required error={errors.name?.message}>
        <Input
          autoFocus
          maxLength={50}
          placeholder="e.g. TypeScript"
          {...fieldA11y("tech-name", errors.name?.message)}
          {...register("name")}
        />
      </FormField>

      <FormField id="tech-category" label="Category" error={errors.category_id?.message}>
        <select
          {...fieldA11y("tech-category", errors.category_id?.message)}
          {...register("category_id")}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <option value="">No category (shown under &quot;Other&quot;)</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {category.name_th ? ` / ${category.name_th}` : ""}
            </option>
          ))}
        </select>
      </FormField>

      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Icon</legend>
            <div
              role="radiogroup"
              aria-label="Icon"
              className="grid max-h-48 grid-cols-6 gap-2 overflow-y-auto rounded-md border border-border p-2"
            >
              {TECH_ICON_KEYS.map((key) => {
                const selected = field.value === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={TECH_ICONS[key].label}
                    title={TECH_ICONS[key].label}
                    onClick={() => field.onChange(selected ? "" : key)}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <TechIcon name={key} className="size-5" />
                  </button>
                );
              })}
            </div>
            {errors.icon?.message ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.icon.message}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Click the selected icon again to use the default.
              </p>
            )}
          </fieldset>
        )}
      />

      <DialogFooter className="sm:justify-between">
        {technology ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => onRequestDelete(technology)}
          >
            Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader className="animate-spin" aria-hidden="true" /> : null}
            {technology ? "Save changes" : "Add skill"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}

function CategoryForm({
  category,
  nextOrder,
  onDone,
  onRequestDelete,
}: {
  category?: SkillCategory;
  nextOrder: number;
  onDone: () => void;
  onRequestDelete?: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SkillCategoryFormValues>({
    resolver: zodResolver(skillCategoryFormSchema),
    defaultValues: {
      name: category?.name ?? "",
      name_th: category?.name_th ?? "",
      sort_order: String(category?.sort_order ?? nextOrder),
    },
  });

  async function onSubmit(values: SkillCategoryFormValues) {
    // Position is changed with the arrows on the category cards, so the
    // existing number is kept (new categories go last).
    const result = await saveSkillCategoryAction(category?.id ?? null, {
      ...values,
      sort_order: String(category?.sort_order ?? nextOrder),
    });
    if (result.ok) {
      toast.success(result.message ?? "Saved.");
      onDone();
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
      setError(field as FieldPath<SkillCategoryFormValues>, { message: messages[0] });
    }
    if (!result.fieldErrors) toast.error(result.error);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle>{category ? "Edit category" : "Add category"}</DialogTitle>
        <DialogDescription>
          A group of skills such as Languages, Backend, Frontend, Database or Tools.
          {category ? "" : " It is added last; move it with the arrows on its card."}
        </DialogDescription>
      </DialogHeader>

      <FormField id="cat-name" label="Name (English)" required error={errors.name?.message}>
        <Input
          autoFocus
          maxLength={50}
          placeholder="Backend"
          {...fieldA11y("cat-name", errors.name?.message)}
          {...register("name")}
        />
      </FormField>

      <FormField id="cat-name-th" label="ชื่อ (ไทย)" error={errors.name_th?.message}>
        <Input
          maxLength={50}
          lang="th"
          placeholder="แบ็กเอนด์"
          {...fieldA11y("cat-name-th", errors.name_th?.message)}
          {...register("name_th")}
        />
      </FormField>

      <DialogFooter className="sm:justify-between">
        {category && onRequestDelete ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={onRequestDelete}
          >
            Delete category
          </Button>
        ) : (
          <span />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader className="animate-spin" aria-hidden="true" /> : null}
            {category ? "Save changes" : "Add category"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
