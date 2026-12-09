import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getAuthContract } from "../api/auth";
import { friendlyError } from "../api/client";
import {
  Button,
  Card,
  Field,
  Notice,
  TextInput,
} from "../components/common/ui";
import { BrandMark } from "../components/BrandMark";
import { useAuth, authErrorMessage } from "../context/AuthContext";
import type { AuthField, AuthContract } from "../types/openapi";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const [contract, setContract] = useState<AuthContract | null>(null);
  const [contractError, setContractError] = useState("");
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();

  useEffect(() => {
    let active = true;
    void getAuthContract()
      .then((result) => {
        if (active) setContract(result);
      })
      .catch((reason: unknown) => {
        if (active)
          setContractError(
            friendlyError(
              reason,
              "The backend OpenAPI document could not be loaded.",
            ),
          );
      });
    if (
      location.state &&
      typeof location.state === "object" &&
      "registered" in location.state
    )
      setSuccess("Your account was created. Sign in to continue.");
    return () => {
      active = false;
    };
  }, [location.state]);

  const operation = useMemo(
    () => (mode === "login" ? contract?.login : contract?.register),
    [contract, mode],
  );
  const fields = operation?.fields ?? [];
  const passwordFields = fields.filter((field) => field.kind === "password");
  const primaryPassword = passwordFields[0]?.name;

  function setValue(field: AuthField, value: string | boolean) {
    setValues((previous) => ({ ...previous, [field.name]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!operation) {
      setError(
        isLogin
          ? "No login operation is documented by the backend."
          : "No registration operation is documented by the backend.",
      );
      return;
    }
    if (!fields.length) {
      setError(
        "The backend schema does not describe the fields required for this form. Check its OpenAPI document.",
      );
      return;
    }
    setBusy(true);
    try {
      if (isLogin) {
        await login(values);
        const target =
          (location.state as { from?: { pathname?: string } } | null)?.from
            ?.pathname ?? "/dashboard";
        navigate(target, { replace: true });
      } else {
        await register(values);

        const emailField = Object.entries(values).find(([key]) =>
          /email/i.test(key),
        );

        const registeredEmail =
          typeof emailField?.[1] === "string" ? emailField[1] : "";

        navigate("/verify-email", {
          replace: true,
          state: { email: registeredEmail },
        });
      }
    } catch (reason) {
      setError(authErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  function renderField(field: AuthField) {
    const isPassword = field.kind === "password";
    const value =
      values[field.name] ??
      field.defaultValue ??
      (field.kind === "checkbox" ? false : "");
    return (
      <Field
        key={field.name}
        label={field.label}
        required={field.required}
        hint={field.description}
      >
        <span className="relative block">
          <TextInput
            type={
              isPassword
                ? field.name === primaryPassword && showPassword
                  ? "text"
                  : "password"
                : field.kind
            }
            name={field.name}
            autoComplete={
              isPassword
                ? isLogin
                  ? "current-password"
                  : "new-password"
                : field.kind === "email"
                  ? "email"
                  : field.name
            }
            value={field.kind === "checkbox" ? undefined : String(value)}
            checked={field.kind === "checkbox" ? Boolean(value) : undefined}
            required={field.required}
            onChange={(event) =>
              setValue(
                field,
                field.kind === "checkbox"
                  ? event.target.checked
                  : event.target.value,
              )
            }
            placeholder={
              field.kind === "email"
                ? "you@example.com"
                : field.kind === "password"
                  ? "Enter your password"
                  : field.label
            }
            className={
              isPassword && field.name === primaryPassword ? "pr-11" : ""
            }
          />
          {isPassword && field.name === primaryPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              className="absolute inset-y-0 right-3 grid place-items-center text-muted hover:text-ink"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          ) : null}
        </span>
      </Field>
    );
  }

  return (
    <main className="min-h-screen bg-earth px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto grid min-h-[min(760px,calc(100vh-4rem))] max-w-6xl overflow-hidden rounded-[28px] border border-line bg-white shadow-card lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden bg-field-800 p-10 text-white lg:flex xl:p-14">
          <div className="absolute -right-24 -top-20 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-4 h-48 w-48 rounded-full border border-white/10" />
          <div className="relative">
            <div className="mb-14 inline-flex rounded-2xl bg-white p-3">
              <BrandMark />
            </div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-field-200">
              Field notes, made clearer
            </p>
            <h1 className="max-w-lg font-heading text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">
              Monitor your crops. Detect problems early.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-field-100">
              Cotton leaf analysis, backend-verified guidance, and a practical
              view of the field in one workspace.
            </p>
          </div>
          <div className="relative flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4">
            <ShieldCheck size={19} className="text-field-200" />
            <p className="text-xs leading-5 text-field-100">
              Model findings are informative. Recommendations come from your
              crop-health system.
            </p>
          </div>
        </section>
        <section className="flex flex-col justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-12 xl:px-16">
          <div className="mb-9 lg:hidden">
            <BrandMark />
          </div>
          <div className="mb-8">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-field-600">
              {isLogin ? "Your field workspace" : "Start with your account"}
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-ink">
              {isLogin ? "Sign in to SCHPAS" : "Create your account"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {isLogin
                ? "Continue monitoring your cotton crops."
                : "Your backend account keeps your crop records together."}
            </p>
          </div>
          {success ? (
            <div className="mb-5">
              <Notice tone="success">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  {success}
                </span>
              </Notice>
            </div>
          ) : null}
          {contractError ? (
            <div className="mb-5">
              <Notice tone="warning">
                {contractError} Check that `VITE_API_BASE_URL` points to a
                browser-reachable backend and that CORS permits this app.
              </Notice>
            </div>
          ) : null}
          {contract && !operation ? (
            <div className="mb-5">
              <Notice tone="warning">
                The backend OpenAPI document does not list a {mode} operation.
                SCHPAS will not guess an authentication endpoint.
              </Notice>
            </div>
          ) : null}
          {error ? (
            <div className="mb-5">
              <Notice tone="warning">{error}</Notice>
            </div>
          ) : null}
          <form onSubmit={submit} className="space-y-4">
            {fields.map(renderField)}
            {!fields.length && !contractError && contract ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-muted">
                Form fields are shown only after the backend schema exposes
                them.
              </p>
            ) : null}
            <Button
              type="submit"
              loading={busy}
              disabled={!operation || !fields.length}
              className="mt-2 w-full"
            >
              {isLogin ? "Sign in" : "Create account"}
              <ArrowRight size={16} />
            </Button>
          </form>
          <p className="mt-7 text-center text-sm text-muted">
            {isLogin ? "Don't have an account?" : "Already registered?"}{" "}
            <Link
              to={isLogin ? "/register" : "/login"}
              className="font-bold text-field-700 underline-offset-4 hover:underline"
            >
              {isLogin ? "Create one" : "Sign in"}
            </Link>
          </p>
          <Card className="mt-8 !bg-field-50 !p-4 !shadow-none">
            <p className="text-xs leading-5 text-field-900">
              AI-powered cotton crop health monitoring. Use model confidence as
              guidance—not as a guaranteed diagnosis.
            </p>
          </Card>
        </section>
      </div>
    </main>
  );
}
