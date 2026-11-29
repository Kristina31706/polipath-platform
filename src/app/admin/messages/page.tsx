import type { Metadata } from "next";
import { deleteMessage, setMessageHandled } from "@/app/actions/site";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Messages" };

export default async function AdminMessagesPage() {
  const messages = await db.contactMessage.findMany({ orderBy: [{ handledAt: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }], take: 200 });
  return (
    <>
      <h1 className="font-serif text-4xl font-bold">Messages</h1>
      <p className="mt-2 text-ink-2">Sent through the contact page. Answer by email, then mark the message as done.</p>
      <div className="mt-6 space-y-4">
        {messages.length === 0 && <Card><p className="text-ink-2">No messages yet.</p></Card>}
        {messages.map((m) => (
          <Card key={m.id} className={m.handledAt ? "opacity-70" : ""}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-serif text-lg font-bold">{m.subject}</p>
                <p className="text-sm text-ink-2">
                  {m.name} · <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="underline underline-offset-2">{m.email}</a> · {timeAgo(m.createdAt)}
                </p>
              </div>
              {m.handledAt ? <Badge tone="ok">Done</Badge> : <Badge tone="brick">New</Badge>}
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words">{m.body}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="btn-ghost">Answer by email</a>
              <form action={setMessageHandled.bind(null, m.id, !m.handledAt)}>
                <button className="text-sm underline underline-offset-2">{m.handledAt ? "Mark as new" : "Mark as done"}</button>
              </form>
              <form action={deleteMessage.bind(null, m.id)}>
                <ConfirmButton message="Delete this message for good?">Delete</ConfirmButton>
              </form>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
