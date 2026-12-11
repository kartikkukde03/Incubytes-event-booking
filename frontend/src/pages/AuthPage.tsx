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
    <div className="mx-auto grid max-w-6xl border-2 border-ink bg-surface zine-shadow lg:grid-cols-12">
      <aside
        aria-label="StagePass overview"
        className="relative flex flex-col justify-between overflow-hidden border-b-2 border-ink bg-ink p-7 text-canvas sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r-2"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-4 select-none font-editorial text-[140px] leading-none italic text-white/[0.05]"
        >
          01
        </span>

        <div className="relative z-10 space-y-5">
          <div className="inline-flex items-center gap-2 bg-accent px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-white">
            <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            <span>BOX OFFICE // VOL.04</span>
          </div>

          <h2 className="font-editorial text-5xl leading-[0.94] text-canvas sm:text-6xl">
            Seats worth <span className="font-normal italic text-vermilion">showing up</span> for.
          </h2>

          <p className="text-sm leading-relaxed text-stone-300">
            Browse live concerts, conferences, theatre, and sports with real-time seat inventory
            and instant digital collector passes.
          </p>
        </div>

        <div className="relative z-10 mt-8 border-2 border-canvas bg-canvas p-4 text-ink">
          <div className="flex items-center justify-between border-b-2 border-ink pb-2">
            <span className="font-mono text-[10px] font-bold uppercase">SPECIMEN // ACCESS</span>
            <span className="border border-ink bg-acid px-2 py-0.5 font-mono text-[10px] font-bold">
              LIVE SYNC
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs">
            <div>
              <span className="block text-[9px] text-ink-muted uppercase">SEAT HOLD</span>
              <span className="font-bold text-ink">ATOMIC</span>
            </div>
            <div>
              <span className="block text-[9px] text-ink-muted uppercase">PASSES</span>
              <span className="inline-flex items-center gap-1 font-bold text-ink">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                VERIFIED
              </span>
            </div>
          </div>
        </div>
      </aside>

      <section className="bg-surface p-6 sm:p-10 lg:col-span-7">
        <div className="mb-6 flex items-center gap-1.5 border-2 border-ink bg-surface-muted p-1 zine-shadow-sm">
          <Link
            to="/login"
            aria-current={!isRegister ? "page" : undefined}
            className={`flex-1 px-4 py-2 text-center font-display text-xs font-bold uppercase tracking-wider transition-colors sm:text-sm ${
              !isRegister ? "bg-ink text-canvas" : "text-ink hover:bg-ink/10"
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/register"
            aria-current={isRegister ? "page" : undefined}
            className={`flex-1 px-4 py-2 text-center font-display text-xs font-bold uppercase tracking-wider transition-colors sm:text-sm ${
              isRegister ? "bg-ink text-canvas" : "text-ink hover:bg-ink/10"
            }`}
          >
            Create account
          </Link>
        </div>

        <div className="mb-6 space-y-1.5">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
            {isRegister ? "PATRON REGISTRATION" : "PATRON ENTRY"}
          </p>
          <h1 className="font-editorial text-4xl leading-none text-ink sm:text-5xl">
            {isRegister ? "Create your StagePass account" : "Sign in to StagePass"}
          </h1>
          <p className="text-sm text-ink-muted">
            {isRegister
              ? "Register to browse upcoming events, reserve seats, and manage your passes."
              : "Sign in to access upcoming events, your ticket vault, and box office controls."}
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
                className="inline-flex min-h-8 items-center gap-1 border border-ink bg-canvas px-2 py-1 font-mono text-[11px] font-bold uppercase text-ink transition-colors hover:bg-acid cursor-pointer"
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
