import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectProvider } from "@/components/project-provider";
import { loadPreview, previewEnabled } from "@/lib/preview";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Preview · ${(await params).id}`, robots: { index: false } };
}

/** A project from the editor, fetched on every load (lib/preview.ts). Dev only. */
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
      <p className="pointer-events-none fixed bottom-2 left-1/2 z-50 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
        Preview from the editor · reload for its latest save
        {errors.length > 0 && ` · ${errors.length} contract error${errors.length > 1 ? "s" : ""} (first: ${errors[0].path}: ${errors[0].message})`}
      </p>
    </ProjectProvider>
  );
}
