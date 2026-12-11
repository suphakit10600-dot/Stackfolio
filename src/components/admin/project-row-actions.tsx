"use client";

import {
  ExternalLink,
  Eye,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  deleteProjectAction,
  setProjectFeaturedAction,
  setProjectStatusAction,
} from "@/app/admin/projects/actions";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRunAction } from "@/hooks/use-run-action";
import type { ProjectSummary } from "@/types";

export function ProjectRowActions({ project }: { project: ProjectSummary }) {
  const { isPending, run } = useRunAction();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const published = project.status === "published";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={isPending}
            aria-label={`Actions for ${project.title}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={`/admin/projects/${project.id}/edit`}>
              <Pencil aria-hidden="true" />
              Edit
            </Link>
          </DropdownMenuItem>

          {published ? (
            <DropdownMenuItem asChild>
              <a
                href={`/en/projects/${project.slug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink aria-hidden="true" />
                View public page
              </a>
            </DropdownMenuItem>
          ) : null}

          <DropdownMenuItem
            onSelect={() =>
              run(() =>
                setProjectStatusAction(
                  project.id,
                  published ? "draft" : "published",
                ),
              )
            }
          >
            {published ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
            {published ? "Unpublish" : "Publish"}
          </DropdownMenuItem>

          <DropdownMenuItem
            onSelect={() =>
              run(() => setProjectFeaturedAction(project.id, !project.featured))
            }
          >
            {project.featured ? (
              <StarOff aria-hidden="true" />
            ) : (
              <Star aria-hidden="true" />
            )}
            {project.featured ? "Remove from featured" : "Mark as featured"}
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirmOpen(true)}
          >
            <Trash2 aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{project.title}&quot; and its uploaded images will be
              permanently removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => run(() => deleteProjectAction(project.id))}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
