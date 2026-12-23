import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewLive } from "@/components/preview-live";
import { ProjectProvider } from "@/components/project-provider";
import { loadPreview, previewEnabled } from "@/lib/preview";

export const dynamic = "force-dynamic";

/** The project's name (the page asks for the same project: one request serves both). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const preview = previewEnabled() ? await loadPreview((await params).id) : undefined;
  return { title: preview?.ok ? preview.project.name : "Preview", robots: { index: false } };
}

/** A project from the editor, fetched on every load (lib/preview.ts). Off in production unless PREVIEW=1. */
export default async function PreviewLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  if (!previewEnabled()) notFound();
  const { id } = await params;
  const preview = await loadPreview(id);
  if (!preview.ok)
    return (
      <main className="grid h-dvh place-items-center p-6 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-lg font-semibold">No preview</h1>
          <p className="text-sm text-neutral-600">{preview.message}</p>
        </div>
      </main>
    );
  const errors = preview.issues.filter((i) => i.severity === "error");
  return (
    <ProjectProvider project={preview.project} base={`/preview/${encodeURIComponent(id)}`}>
      {children}
      <PreviewLive
        id={id}
        note={errors.length ? ` · ${errors.length} contract error${errors.length > 1 ? "s" : ""} (first: ${errors[0].path}: ${errors[0].message})` : undefined}
      />
    </ProjectProvider>
  );
}
