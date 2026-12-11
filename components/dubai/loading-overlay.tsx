/** Full-screen loader for the Palm Jumeirah views. Fades out (and stops catching clicks) once `done`. */
export function LoadingOverlay({ label, done, error }: { label: string; done: boolean; error?: string }) {
  return (
    <div
      className={`absolute inset-0 z-50 grid place-items-center bg-[#071c27] transition-opacity duration-500 ${done ? "pointer-events-none opacity-0" : "opacity-100"}`}
      role={error ? "alert" : "status"}
      aria-live="polite"
      aria-hidden={done}
    >
      <div className={`flex flex-col items-center gap-4 text-sm text-white/90 ${done ? "invisible" : ""}`}>
        {error ? (
          <p className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4">{error}</p>
        ) : (
          <>
            <span className="size-10 animate-spin rounded-full border-[3px] border-white/20 border-t-[#91eee4] motion-reduce:animate-none" />
            <p className="font-medium tracking-wide">{label}</p>
          </>
        )}
      </div>
    </div>
  );
}
