import {
  Atom,
  Binary,
  Bot,
  Box,
  Braces,
  Cloud,
  Code,
  Cpu,
  Database,
  FileCode,
  GitBranch,
  Globe,
  HardDrive,
  Layers,
  LayoutDashboard,
  Lock,
  Network,
  Package,
  Palette,
  Rocket,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Workflow,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * Icons an admin can assign to a technology. The database stores only the key,
 * so the registry can change without a migration.
 */
export const TECH_ICONS = {
  code: { label: "Code", Icon: Code },
  braces: { label: "Braces", Icon: Braces },
  "file-code": { label: "File code", Icon: FileCode },
  atom: { label: "Atom", Icon: Atom },
  layers: { label: "Layers", Icon: Layers },
  server: { label: "Server", Icon: Server },
  database: { label: "Database", Icon: Database },
  "hard-drive": { label: "Storage", Icon: HardDrive },
  cloud: { label: "Cloud", Icon: Cloud },
  globe: { label: "Web", Icon: Globe },
  smartphone: { label: "Mobile", Icon: Smartphone },
  terminal: { label: "Terminal", Icon: Terminal },
  cpu: { label: "Hardware", Icon: Cpu },
  palette: { label: "Design", Icon: Palette },
  "git-branch": { label: "Git", Icon: GitBranch },
  package: { label: "Package", Icon: Package },
  box: { label: "Container", Icon: Box },
  shield: { label: "Security", Icon: Shield },
  lock: { label: "Auth", Icon: Lock },
  workflow: { label: "Workflow", Icon: Workflow },
  network: { label: "Network", Icon: Network },
  wrench: { label: "Tooling", Icon: Wrench },
  rocket: { label: "Deploy", Icon: Rocket },
  zap: { label: "Zap", Icon: Zap },
  sparkles: { label: "AI", Icon: Sparkles },
  bot: { label: "Bot", Icon: Bot },
  binary: { label: "Binary", Icon: Binary },
  dashboard: { label: "Dashboard", Icon: LayoutDashboard },
} as const satisfies Record<string, { label: string; Icon: LucideIcon }>;

export type TechIconKey = keyof typeof TECH_ICONS;

export const TECH_ICON_KEYS = Object.keys(TECH_ICONS) as [
  TechIconKey,
  ...TechIconKey[],
];

export function isTechIconKey(value: string | null | undefined): value is TechIconKey {
  return Boolean(value) && Object.hasOwn(TECH_ICONS, value as string);
}

export function TechIcon({
  name,
  className,
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const Icon = isTechIconKey(name) ? TECH_ICONS[name].Icon : Code;
  return <Icon className={className} aria-hidden="true" />;
}
