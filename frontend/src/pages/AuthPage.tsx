import { useDocumentTitle } from "../utils/useDocumentTitle";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  useDocumentTitle(mode === "login" ? "Sign In" : "Create Account");

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-border bg-surface p-8 shadow-xs">
      <h1 className="text-3xl font-semibold text-ink">
        {mode === "login" ? "Sign in to StagePass" : "Create your StagePass account"}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Authentication forms will be implemented in the next stage.
      </p>
    </section>
  );
}
