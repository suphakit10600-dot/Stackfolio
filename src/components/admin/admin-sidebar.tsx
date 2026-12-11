"use client";

import {
  Award,
  Briefcase,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Tags,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/(auth)/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Shows the unread message count. */
  badge?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/technologies", label: "Skills", icon: Tags },
  { href: "/admin/experience", label: "Experience", icon: Briefcase },
  { href: "/admin/credentials", label: "Certs & reviews", icon: Award },
  { href: "/admin/messages", label: "Messages", icon: Mail, badge: true },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function SidebarContent({
  email,
  unreadMessages,
  onNavigate,
}: {
  email: string | undefined;
  unreadMessages: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Admin" className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact, badge }) => {
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                active && "bg-accent text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
              {badge && unreadMessages > 0 ? (
                <span
                  className="ml-auto rounded-full bg-primary px-2 py-0.5 font-mono text-xs text-primary-foreground"
                  aria-label={`${unreadMessages} unread`}
                >
                  {unreadMessages > 99 ? "99+" : unreadMessages}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-border p-3">
        {/* Plain anchor: opens the public site in a new tab, no router prefetch. */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          View site
        </a>
        <div className="px-3">
          <p className="truncate text-xs text-muted-foreground" title={email}>
            {email ?? "Signed in"}
          </p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm" className="w-full">
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}

export function AdminSidebar({
  email,
  unreadMessages,
}: {
  email: string | undefined;
  unreadMessages: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-border bg-card/50 md:block">
        <div className="flex h-14 items-center justify-between border-b border-border pl-6 pr-3">
          <span className="font-mono text-sm font-semibold">
            <span className="text-primary">~/</span>admin
          </span>
          <ThemeToggle />
        </div>
        <div className="h-[calc(100%-3.5rem)]">
          <SidebarContent email={email} unreadMessages={unreadMessages} />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur md:hidden">
        <span className="font-mono text-sm font-semibold">
          <span className="text-primary">~/</span>admin
        </span>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open admin menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetHeader className="border-b border-border">
                <SheetTitle className="font-mono">
                  <span className="text-primary">~/</span>admin
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Admin navigation
                </SheetDescription>
              </SheetHeader>
              <SidebarContent
                email={email}
                unreadMessages={unreadMessages}
                onNavigate={() => setOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </>
  );
}
