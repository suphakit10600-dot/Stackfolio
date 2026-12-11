import {
  ExternalLink,
  FilePen,
  FolderKanban,
  Globe,
  Mail,
  Plus,
  Settings,
  Tags,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { getDashboardStats } from "@/services/admin/projects";

export const metadata: Metadata = { title: "Dashboard" };

// Private, session-dependent page: it is expected to wait for the server.
export const instant = false;

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="An overview of your portfolio content."
        actions={
          <Button asChild>
            <Link href="/admin/projects/new">
              <Plus aria-hidden="true" />
              New project
            </Link>
          </Button>
        }
      />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total projects" value={stats.total} icon={FolderKanban} />
        <StatCard
          label="Published"
          value={stats.published}
          icon={Globe}
          tone="text-success"
        />
        <StatCard
          label="Drafts"
          value={stats.draft}
          icon={FilePen}
          tone="text-warning"
        />
        <StatCard
          label="Unread messages"
          value={stats.unreadMessages}
          icon={Mail}
          tone="text-secondary"
        />
      </dl>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <Card>
          <CardHeader>
            <CardTitle>Recent projects</CardTitle>
            <CardDescription>Last edited first.</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recent.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No projects yet. Create your first one to get started.
                </p>
                <Button asChild className="mt-4" size="sm">
                  <Link href="/admin/projects/new">
                    <Plus aria-hidden="true" />
                    New project
                  </Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {stats.recent.map((project) => (
                  <li
                    key={project.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/projects/${project.id}/edit`}
                        className="block truncate font-medium hover:text-primary"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Updated {formatDate(project.updated_at)}
                      </p>
                    </div>
                    <StatusBadge status={project.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <QuickAction href="/admin/projects/new" icon={Plus} label="New project" />
            <QuickAction href="/admin/projects" icon={FolderKanban} label="Manage projects" />
            <QuickAction href="/admin/technologies" icon={Tags} label="Skills" />
            <QuickAction href="/admin/messages" icon={Mail} label="Messages" />
            <QuickAction href="/admin/settings" icon={Settings} label="Profile settings" />
            <QuickAction href="/" icon={ExternalLink} label="View site" external />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone = "text-primary",
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: string;
}) {
  return (
    <Card className="gap-2 py-5">
      <CardContent className="flex items-center justify-between">
        <div>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold">{value}</dd>
        </div>
        <Icon className={`size-8 ${tone}`} aria-hidden="true" />
      </CardContent>
    </Card>
  );
}

function QuickAction({
  href,
  icon: Icon,
  label,
  external,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  external?: boolean;
}) {
  return (
    <Button asChild variant="outline" className="justify-start">
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          <Icon aria-hidden="true" />
          {label}
        </a>
      ) : (
        <Link href={href}>
          <Icon aria-hidden="true" />
          {label}
        </Link>
      )}
    </Button>
  );
}
