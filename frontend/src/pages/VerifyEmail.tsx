import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiClient, friendlyError } from "../api/client";
import { Button, Card, Notice, TextInput } from "../components/common/ui";
import { BrandMark } from "../components/BrandMark";

type LocationState = {
  email?: string;
};

export function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const emailFromState = (location.state as LocationState | null)?.email ?? "";

  const [email, setEmail] = useState(emailFromState);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!emailFromState) {
      return;
    }

    setEmail(emailFromState);
  }, [emailFromState]);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!code.trim()) {
      setError("Please enter the verification code.");
      return;
    }

    setBusy(true);

    try {
      await apiClient.post("/users/verify-email", {
  email: email.trim(),
  code: code.trim(),
});

      setSuccess("Email verified successfully. You can now sign in.");

      setTimeout(() => {
        navigate("/login", {
          replace: true,
          state: { registered: true },
        });
      }, 800);
    } catch (reason) {
      setError(
  friendlyError(
    reason,
    "The verification code could not be confirmed.",
  ),
);
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setResending(true);

    try {
      await apiClient.post("/users/resend-verification-code", {
        email: email.trim(),
      });

      setSuccess("A new verification code has been sent.");
    } catch (reason) {
      setError(
  friendlyError(
    reason,
    "The verification code could not be resent.",
  ),
);
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="min-h-screen bg-earth px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex min-h-[min(760px,calc(100vh-4rem))] max-w-xl items-center">
        <Card className="w-full !p-6 sm:!p-10">
          <div className="mb-8">
            <BrandMark />
          </div>

          <div className="mb-8">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-field-600">
              Email verification
            </p>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-ink">
              Verify your email
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted">
              Enter the verification code sent to your email address before
              signing in to SCHPAS.
            </p>
          </div>

          {error ? (
            <div className="mb-5">
              <Notice tone="warning">{error}</Notice>
            </div>
          ) : null}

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

          <form onSubmit={verify} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Email address
              </label>

              <TextInput
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Verification code
              </label>

              <TextInput
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter verification code"
                inputMode="numeric"
                autoComplete="one-time-code"
              />
            </div>

            <Button type="submit" loading={busy} className="w-full">
              Verify email
              <ArrowRight size={16} />
            </Button>
          </form>

          <button
            type="button"
            onClick={() => void resendCode()}
            disabled={resending}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold text-field-700 hover:underline disabled:opacity-50"
          >
            <RefreshCw size={15} />
            {resending ? "Sending…" : "Resend verification code"}
          </button>

          <div className="mt-8 flex items-start gap-3 rounded-2xl bg-field-50 p-4">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-field-700" />

            <p className="text-xs leading-5 text-field-900">
              Your account must be verified before you can sign in.
            </p>
          </div>

          <p className="mt-7 text-center text-sm text-muted">
            Already verified?{" "}
            <Link
              to="/login"
              className="font-bold text-field-700 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </main>
  );
}
