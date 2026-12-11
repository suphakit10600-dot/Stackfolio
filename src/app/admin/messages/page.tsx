import type { Metadata } from "next";
import { MessagesInbox } from "@/components/admin/messages-inbox";
import { PageHeader } from "@/components/admin/page-header";
import { listMessages } from "@/services/admin/messages";

export const metadata: Metadata = { title: "Messages" };
export const instant = false;

export default async function AdminMessagesPage() {
  const messages = await listMessages();
  const unread = messages.filter((message) => !message.is_read).length;

  return (
    <>
      <PageHeader
        title="Messages"
        description={
          unread > 0
            ? `${unread} unread. Sent from the contact form on your site.`
            : "Sent from the contact form on your site."
        }
      />
      <MessagesInbox messages={messages} />
    </>
  );
}
