"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { Beat } from "@/lib/types";
import { CONTACT } from "@/lib/site";
import { chatLink, PROFILE_URL } from "@/lib/instagram";
import { submitInquiry } from "@/app/actions/inquiry";
import { CoverImage } from "@/components/CoverImage";
import { PlayButton } from "@/components/player/PlayButton";
import { usePicks } from "@/components/bundle/PicksProvider";

const field =
  "w-full rounded border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--text)] outline-none focus:border-[var(--text)]";
const primary =
  "rounded bg-[var(--accent)] px-7 py-4 text-lg font-semibold text-[var(--accent-ink)] hover:opacity-90";

function buildMessage(beats: Beat[], project: string) {
  return [
    "Hey JIGBA, I want to talk about a special bundle:",
    ...beats.map((b) => `- ${b.title}`),
    ...(project.trim() ? ["", `My project: ${project.trim()}`] : []),
  ].join("\n");
}

export function BundleView({ beats }: { beats: Beat[] }) {
  const { picks, toggle } = usePicks();
  const [project, setProject] = useState("");
  const [handle, setHandle] = useState("");
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const saved = useRef("");
  const messageRef = useRef<HTMLTextAreaElement>(null);

  // A beat sold since it was picked is no longer in the list, so it drops out here.
  const chosen = picks.flatMap((p) => beats.find((b) => b.slug === p.slug) ?? []);

  if (chosen.length === 0)
    return (
      <div className="mt-9">
        <p className="mb-6 text-lg">
          Tap <span className="font-semibold">+</span> on any cover to add it
          here.
        </p>
        <Link href="/beats" className={`inline-block ${primary}`}>
          Browse beats
        </Link>
      </div>
    );

  const message = buildMessage(chosen, project);
  // Nothing is picked during server rendering, so from here on this only runs in the browser.
  const chat = chatLink();

  /**
   * Runs on the tap that also follows the link. Instagram links can't carry a message, so it goes to
   * the clipboard for the artist to paste. Copying must not wait for anything: opening the link from
   * code afterwards would lead to Instagram's website instead of the app.
   */
  function copyAndGo(e: React.MouseEvent) {
    const contact = handle.trim();
    const key = `${contact}\n${message}`;
    // Leaving a handle is optional. With one, JIGBA also gets the picks under Inquiries.
    if (contact && saved.current !== key) {
      saved.current = key;
      const form = new FormData();
      form.set("artist_name", contact.slice(0, 120));
      form.set("contact", `Instagram: ${contact}`);
      form.set("message", `Special bundle. ${project.trim()}`.trim());
      for (const b of chosen) if (b.id) form.append("beat_id", b.id);
      submitInquiry({ ok: false }, form).catch(() => {});
    }
    const box = messageRef.current;
    box?.focus({ preventScroll: true });
    box?.setSelectionRange(0, message.length);
    if (document.execCommand("copy")) {
      setCopied("yes");
    } else if (navigator.clipboard) {
      setCopied("yes");
      navigator.clipboard.writeText(message).catch(() => setCopied("failed"));
    } else {
      // Stay here so the artist can copy it by hand.
      e.preventDefault();
      setCopied("failed");
    }
  }

  return (
    <div className="mt-9 grid gap-10 lg:grid-cols-2 lg:gap-16">
      <section>
        <h2 className="mb-3 text-lg font-semibold">
          {chosen.length} {chosen.length === 1 ? "beat" : "beats"} picked
        </h2>
        <ul className="border-b border-[var(--line)]">
          {chosen.map((b) => (
            <li
              key={b.slug}
              className="flex items-center gap-4 border-t border-[var(--line)] py-3"
            >
              <div className="w-16 shrink-0">
                <CoverImage beat={b} sizes="64px" />
              </div>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/beats/${b.slug}`}
                  className="block truncate text-lg font-semibold hover:underline"
                >
                  {b.title}
                </Link>
                <button
                  type="button"
                  onClick={() => toggle(b)}
                  aria-label={`Remove ${b.title}`}
                  className="py-1 text-sm text-[var(--muted)] underline underline-offset-4 hover:text-[var(--text)]"
                >
                  Remove
                </button>
              </div>
              <PlayButton beat={b} queue={chosen} />
            </li>
          ))}
        </ul>
        <Link
          href="/beats"
          className="mt-5 inline-block font-medium underline underline-offset-4"
        >
          Add more beats
        </Link>
      </section>

      {chosen.length === 1 ? (
        <section>
          <p className="max-w-md text-lg">
            Add at least one more to talk about a bundle. If you only want this
            one, you can lock it in from its page.
          </p>
          <Link
            href={`/beats/${chosen[0].slug}`}
            className="mt-5 inline-block font-medium underline underline-offset-4"
          >
            Go to {chosen[0].title}
          </Link>
        </section>
      ) : (
        <section className="flex max-w-xl flex-col items-start gap-5">
          <label className="flex w-full flex-col gap-1.5 font-medium">
            Working on a project? (optional)
            <textarea
              rows={3}
              maxLength={600}
              value={project}
              onChange={(e) => {
                setProject(e.target.value);
                setCopied(null);
              }}
              placeholder="An EP, an album, a mixtape… and how many beats you still need"
              className={`${field} font-normal`}
            />
          </label>
          <label className="flex w-full flex-col gap-1.5 font-medium">
            Your Instagram (optional)
            <input
              maxLength={60}
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@handle"
              autoCapitalize="none"
              autoCorrect="off"
              className={`${field} font-normal`}
            />
            <span className="text-sm font-normal text-[var(--muted)]">
              Leave it and JIGBA also gets your picks here, in case the chat
              gets lost.
            </span>
          </label>
          <label className="flex w-full flex-col gap-1.5 font-medium">
            Your message
            <textarea
              ref={messageRef}
              readOnly
              rows={message.split("\n").length + 1}
              value={message}
              className={`${field} resize-none bg-[var(--surface)] font-normal`}
            />
          </label>
          <a
            href={chat.href}
            target={chat.appProfile ? undefined : "_blank"}
            rel="noopener"
            onClick={copyAndGo}
            className={primary}
          >
            Copy message and open Instagram
          </a>
          <p aria-live="polite" className="text-[var(--muted)]">
            {copied === "yes" && (
              <span className="font-semibold text-[var(--text)]">
                {chat.appProfile && !chat.profileOnly
                  ? "Message copied. Paste it in the chat. "
                  : "Message copied. Tap Message on the profile and paste it. "}
              </span>
            )}
            {copied === "failed" &&
              "Your browser didn't let us copy it. Copy the message above first. "}
            {chat.profileOnly ? (
              <>
                {copied ? "Nothing opened? Close" : "If nothing opens, close"}{" "}
                this window, go to @{CONTACT.instagram} on Instagram and paste
                the message in the chat.
              </>
            ) : chat.appProfile ? (
              <>
                Chat didn&apos;t open?{" "}
                <a
                  href={chat.appProfile}
                  className="underline underline-offset-4"
                >
                  Open @{CONTACT.instagram} in the app
                </a>{" "}
                and tap Message.
              </>
            ) : (
              <>
                You can also write to{" "}
                <a
                  href={PROFILE_URL}
                  target="_blank"
                  rel="noopener"
                  className="underline underline-offset-4"
                >
                  @{CONTACT.instagram}
                </a>
                .
              </>
            )}
          </p>
        </section>
      )}
    </div>
  );
}
