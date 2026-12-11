"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setTheme, useIsDark } from "@/hooks/use-is-dark";

interface ThemeToggleProps {
  /** Accessible names, so the public site can translate them. */
  labels?: { toLight: string; toDark: string };
  className?: string;
}

/** Sun/moon button that flips between the light and dark theme. */
export function ThemeToggle({
  labels = { toLight: "Switch to light theme", toDark: "Switch to dark theme" },
  className,
}: ThemeToggleProps) {
  const isDark = useIsDark();
  const label = isDark ? labels.toLight : labels.toDark;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={className}
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {/* Same icon for server and client until the stored choice is applied. */}
      {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
