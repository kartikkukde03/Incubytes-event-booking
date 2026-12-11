import { ArrowRight, Eye, EyeOff, ShieldCheck, Ticket } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { Button } from "../components/ui/Button";
import { InputField } from "../components/ui/Input";
import { ErrorBanner } from "../components/ui/StatusFeedback";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../utils/useDocumentTitle";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  useDocumentTitle(isRegister ? "Create Account" : "Sign In");

  const { login, register, sessionNotice, clearSessionNotice } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ name?: boolean; email?: boolean; password?: boolean }>({});
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFieldErrors({});
    setServerError(null);
    setTouched({});
    setShowPassword(false);
  }, [mode]);

  const validateField = (
    field: keyof FieldErrors,
    values = { name, email, password },
  ): string | undefined => {
    if (field === "name" && isRegister) {
      const cleaned = values.name.trim();
      if (!cleaned) return "Full name is required.";
      if (cleaned.length > 100) return "Full name must be 100 characters or fewer.";
    }

    if (field === "email") {
      const cleaned = values.email.trim();
      if (!cleaned || !EMAIL_REGEX.test(cleaned)) {
        return "Enter a valid email address.";
      }
    }

    if (field === "password") {
      if (!values.password) {
        return "Password is required.";
      }
      if (isRegister) {
        if (values.password.length < 8) {
          return "Password must be at least 8 characters.";
        }
        if (new TextEncoder().encode(values.password).length > 72) {
          return "Password must not exceed 72 UTF-8 bytes.";
        }
      }
    }

    return undefined;
  };

  const handleBlur = (field: keyof FieldErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(field);
    setFieldErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleFieldChange = (field: keyof FieldErrors, value: string) => {
    const nextValues = { name, email, password, [field]: value };
    if (field === "name") setName(value);
    if (field === "email") setEmail(value);
    if (field === "password") setPassword(value);

    if (fieldErrors[field]) {
      const error = validateField(field, nextValues);
      setFieldErrors((prev) => ({ ...prev, [field]: error }));
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    clearSessionNotice();

    const nextErrors: FieldErrors = {
      name: isRegister ? validateField("name") : undefined,
      email: validateField("email"),
      password: validateField("password"),
    };
    setFieldErrors(nextErrors);
    setTouched({ name: isRegister, email: true, password: true });

    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = isRegister
        ? await register({ name: name.trim(), email: email.trim(), password })
        : await login({ email: email.trim(), password });

      notify(
        isRegister
          ? `Welcome to StagePass, ${loggedInUser.name}!`
          : `Welcome back, ${loggedInUser.name}.`,
        "success",
      );

      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from
        ?.pathname;
      navigate(fromPath && fromPath !== "/login" && fromPath !== "/register" ? fromPath : "/", {
        replace: true,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to reach the box office server. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordError = touched.password || fieldErrors.password ? fieldErrors.password : undefined;

  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-4 lg:grid-cols-12 lg:items-stretch">
      <aside
        aria-label="StagePass overview"
        className="flex flex-col justify-between rounded-3xl bg-ink p-7 text-white sm:p-9 lg:col-span-5"
      >
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs uppercase tracking-wider text-stone-200">
            <Ticket className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
            <span>Direct Box Office</span>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Seats worth showing up for.
            </h2>
            <p className="text-sm leading-relaxed text-stone-300">
              Browse live concerts, theatre, conferences, and sports with real-time seat inventory
              and instant digital ticket passes.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-dashed border-white/20 pt-6">
          <dl className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="font-mono uppercase tracking-wider text-stone-400">Seat Hold</dt>
              <dd className="mt-1 text-sm font-semibold text-white">Atomic &amp; verified</dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-wider text-stone-400">Passes</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Self-service cancel</span>
              </dd>
            </div>
          </dl>
        </div>
      </aside>

      <section className="rounded-3xl border border-border bg-surface p-6 shadow-xs sm:p-9 lg:col-span-7">
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-border bg-surface-muted p-1">
          <Link
            to="/login"
            aria-current={!isRegister ? "page" : undefined}
            className={`flex-1 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition-colors ${
              !isRegister ? "bg-surface text-ink shadow-2xs" : "text-ink-muted hover:text-ink"
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/register"
            aria-current={isRegister ? "page" : undefined}
            className={`flex-1 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition-colors ${
              isRegister ? "bg-surface text-ink shadow-2xs" : "text-ink-muted hover:text-ink"
            }`}
          >
            Create account
          </Link>
        </div>

        <div className="mb-6 space-y-1.5">
          <h1 className="text-2xl font-semibold text-ink sm:text-3xl">
            {isRegister ? "Create your StagePass account" : "Sign in to StagePass"}
          </h1>
          <p className="text-sm text-ink-muted">
            {isRegister
              ? "Register to browse upcoming events, reserve seats, and manage your bookings."
              : "Sign in to access upcoming events, your ticket passes, and box office controls."}
          </p>
        </div>

        {sessionNotice ? (
          <div className="mb-5">
            <ErrorBanner message={sessionNotice} />
          </div>
        ) : null}

        {serverError ? (
          <div className="mb-5">
            <ErrorBanner message={serverError} />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {isRegister ? (
            <InputField
              ref={nameRef}
              label="Full name"
              name="name"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              maxLength={100}
              placeholder="Ada Lovelace"
              value={name}
              error={touched.name || fieldErrors.name ? fieldErrors.name : undefined}
              onBlur={() => handleBlur("name")}
              onChange={(e) => handleFieldChange("name", e.target.value)}
            />
          ) : null}

          <InputField
            ref={emailRef}
            label="Email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            required
            placeholder="you@example.com"
            value={email}
            error={touched.email || fieldErrors.email ? fieldErrors.email : undefined}
            onBlur={() => handleBlur("email")}
            onChange={(e) => handleFieldChange("email", e.target.value)}
          />

          <InputField
            ref={passwordRef}
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            enterKeyHint="done"
            required
            minLength={isRegister ? 8 : 1}
            maxLength={72}
            hint={isRegister ? "Must be 8 to 72 characters." : undefined}
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            value={password}
            error={passwordError}
            onBlur={() => handleBlur("password")}
            onChange={(e) => handleFieldChange("password", e.target.value)}
            rightElement={
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </button>
            }
          />

          <Button
            type="submit"
            size="lg"
            isLoading={isSubmitting}
            loadingText={isRegister ? "Creating account..." : "Signing in..."}
            className="w-full"
          >
            <span>{isRegister ? "Create account" : "Sign in"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </section>
    </div>
  );
}
