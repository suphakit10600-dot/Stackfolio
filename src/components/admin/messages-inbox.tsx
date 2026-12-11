"use client";

import { Inbox, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  deleteMessageAction,
  setMessageReadAction,
} from "@/app/admin/messages/actions";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRunAction } from "@/hooks/use-run-action";
import { cn } from "@/lib/utils";
import type { ContactMessage } from "@/types";

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function MessagesInbox({ messages }: { messages: ContactMessage[] }) {
  const { run, isPending } = useRunAction();
  const [toDelete, setToDelete] = useState<ContactMessage | null>(null);

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
        <Inbox className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">No messages yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Messages sent through the contact form on your site appear here.
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-4">
        {messages.map((message) => (
          <li
            key={message.id}
            className={cn(
              "rounded-xl border bg-card p-4 sm:p-5",
              message.is_read ? "border-border" : "border-primary/50",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="break-words font-medium">{message.name}</p>
                  {!message.is_read ? (
                    <Badge className="bg-primary text-primary-foreground">New</Badge>
                  ) : null}
                  <Badge variant="outline" className="font-mono text-xs uppercase">
                    {message.locale}
                  </Badge>
                </div>
                <a
                  href={`mailto:${message.email}`}
                  className="break-all text-sm text-primary hover:underline"
                >
                  {message.email}
                </a>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDateTime(message.created_at)}
                </p>
              </div>

              <div className="flex shrink-0 gap-1">
                <Button asChild variant="ghost" size="icon-sm" aria-label={`Reply to ${message.name}`}>
                  <a href={`mailto:${message.email}`}>
                    <Reply />
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={isPending}
                  aria-label={message.is_read ? "Mark as unread" : "Mark as read"}
                  title={message.is_read ? "Mark as unread" : "Mark as read"}
                  onClick={() => run(() => setMessageReadAction(message.id, !message.is_read))}
                >
                  {message.is_read ? <Mail /> : <MailOpen />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete message from ${message.name}`}
                  onClick={() => setToDelete(message)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </div>

            {/* Plain text only: never rendered as HTML. */}
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">
              {message.message}
            </p>
          </li>
        ))}
      </ul>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              The message from {toDelete?.name} will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (toDelete) run(() => deleteMessageAction(toDelete.id));
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
