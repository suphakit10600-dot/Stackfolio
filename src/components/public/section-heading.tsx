import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  /** Small monospace label, e.g. "featured". Rendered as a code comment. */
  eyebrow?: string;
  title: string;
  description?: string;
  as?: "h1" | "h2";
  /** Id for the heading element, used by `aria-labelledby` on the section. */
  id?: string;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  as: Heading = "h2",
  id,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow ? (
        <p className="mb-2 font-mono text-sm text-primary">{eyebrow}</p>
      ) : null}
      <Heading
        id={id}
        className="text-3xl font-semibold tracking-tight sm:text-4xl"
      >
        {title}
      </Heading>
      {description ? (
        <p className="mt-3 text-base text-muted-foreground sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}
