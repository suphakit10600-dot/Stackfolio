"use client";

import { Loader, Plus } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { saveTechnologyAction } from "@/app/admin/technologies/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { groupTechnologies } from "@/lib/tech-groups";
import { TechIcon } from "@/lib/tech-icons";
import { cn } from "@/lib/utils";
import { technologyFormSchema } from "@/lib/validations/technology";
import type { SkillCategory, Technology } from "@/types";

interface TechnologyPickerProps {
  technologies: Technology[];
  categories: SkillCategory[];
  value: string[];
  onChange: (ids: string[]) => void;
}

/**
 * Chooses a project's technologies, grouped by category (Languages, Backend,
 * Database, Tools ...). A missing technology can be created on the spot.
 */
export function TechnologyPicker({
  technologies,
  categories,
  value,
  onChange,
}: TechnologyPickerProps) {
  const uid = useId();
  // Technologies created here show up immediately, before the server refresh arrives.
  const [created, setCreated] = useState<Technology[]>([]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(
    () =>
      categories.find((category) => category.name.toLowerCase() === "languages")?.id ??
      categories[0]?.id ??
      "",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const all = useMemo(() => {
    const known = new Set(technologies.map((tech) => tech.id));
    return [...technologies, ...created.filter((tech) => !known.has(tech.id))];
  }, [technologies, created]);

  const groups = useMemo(() => groupTechnologies(all, categories), [all, categories]);

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  async function addTechnology() {
    setError(null);
    const parsed = technologyFormSchema.safeParse({
      name,
      icon: "",
      category_id: categoryId,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid technology.");
      return;
    }

    setSaving(true);
    try {
      const result = await saveTechnologyAction(null, parsed.data);
      if (!result.ok || !result.data) {
        setError(result.ok ? "Could not add the technology." : result.error);
        return;
      }
      setCreated((current) => [
        ...current,
        {
          id: result.data!.id,
          name: parsed.data.name,
          icon: null,
          category_id: parsed.data.category_id || null,
          created_at: new Date().toISOString(),
        },
      ]);
      onChange([...value, result.data.id]);
      setName("");
      toast.success(`${parsed.data.name} added and selected.`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No technologies yet. Add the first one below.
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.category?.id ?? "other"}>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                {group.category?.name ?? "Other"}
                {group.category?.name_th ? ` · ${group.category.name_th}` : ""}
              </p>
              <ul className="flex flex-wrap gap-2">
                {group.technologies.map((tech) => {
                  const selected = value.includes(tech.id);
                  return (
                    <li key={tech.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggle(tech.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                        )}
                      >
                        <TechIcon name={tech.icon} className="size-3.5" />
                        {tech.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-border pt-3">
        {!adding ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" />
            Add a technology
          </Button>
        ) : (
          <div className="space-y-3 rounded-lg border border-border bg-background/50 p-3">
            <div className="space-y-1.5">
              <label htmlFor={`${uid}-name`} className="text-xs font-medium">
                Name
              </label>
              <Input
                id={`${uid}-name`}
                value={name}
                maxLength={50}
                placeholder="e.g. PostgreSQL"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${uid}-error` : undefined}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  // Enter adds the technology instead of submitting the whole project form.
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void addTechnology();
                  }
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${uid}-category`} className="text-xs font-medium">
                Group
              </label>
              <select
                id={`${uid}-category`}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {category.name_th ? ` / ${category.name_th}` : ""}
                  </option>
                ))}
                <option value="">Other (no group)</option>
              </select>
            </div>

            {error ? (
              <p id={`${uid}-error`} role="alert" className="text-xs text-destructive">
                {error}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={saving} onClick={() => void addTechnology()}>
                {saving ? <Loader className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
                Add
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setAdding(false);
                  setError(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
