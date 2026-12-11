import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon, SocialIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types";

interface SocialItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

/** Every public contact channel of the profile, in display order. */
export function getSocialItems(
  profile: Profile | null,
  options: { includeEmail?: boolean } = {},
): SocialItem[] {
  const { includeEmail = true } = options;
  if (!profile) return [];

  const items: SocialItem[] = [];
  if (profile.github_url) {
    items.push({
      label: "GitHub",
      href: profile.github_url,
      icon: <GithubIcon className="size-5" />,
    });
  }
  if (profile.linkedin_url) {
    items.push({
      label: "LinkedIn",
      href: profile.linkedin_url,
      icon: <LinkedinIcon className="size-5" />,
    });
  }
  for (const link of profile.social_links) {
    items.push({
      label: link.label,
      href: link.url,
      icon: <SocialIcon url={link.url} className="size-5" />,
    });
  }
  if (profile.email && includeEmail) {
    items.push({
      label: "Email",
      href: `mailto:${profile.email}`,
      icon: <Mail className="size-5" aria-hidden="true" />,
    });
  }
  return items;
}

export function SocialLinks({
  profile,
  className,
  includeEmail = true,
}: {
  profile: Profile | null;
  className?: string;
  /** Hide the envelope icon where the address is already shown as text. */
  includeEmail?: boolean;
}) {
  const items = getSocialItems(profile, { includeEmail });
  if (items.length === 0) return null;

  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      {items.map((item) => (
        <li key={`${item.label}-${item.href}`}>
          <a
            href={item.href}
            target={item.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
          >
            {item.icon}
          </a>
        </li>
      ))}
    </ul>
  );
}
