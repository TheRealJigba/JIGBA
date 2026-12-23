import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getBeats } from "@/lib/catalog";
import { InAppNotice } from "@/components/InAppBrowser";
import { Workspace, type CatalogInfo } from "./Workspace";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

async function Loader({
  params,
}: {
  params: PageProps<"/studio/[projectId]">["params"];
}) {
  const { projectId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) notFound();
  // The project itself lives in the visitor's browser; the server only says which beats are still available.
  const catalog: Record<string, CatalogInfo> = Object.fromEntries(
    (await getBeats()).map((b) => [
      b.slug,
      { status: b.status, previewUrl: b.previewUrl, peaksUrl: b.peaksUrl },
    ]),
  );
  return <Workspace projectId={projectId} catalog={catalog} />;
}

export default function StudioProjectPage({
  params,
}: PageProps<"/studio/[projectId]">) {
  return (
    <div className="px-5 py-10">
      {/* The project is only in this browser, so the link goes to the Studio's front page. */}
      <InAppNotice reason="studio" path="/studio" menu={false} />
      <Suspense
        fallback={<p className="text-[var(--muted)]">Opening the Studio…</p>}
      >
        <Loader params={params} />
      </Suspense>
    </div>
  );
}
