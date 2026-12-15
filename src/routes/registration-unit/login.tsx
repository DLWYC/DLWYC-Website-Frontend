import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Lock, QrCode, UserCheck } from "lucide-react";
import { toast } from "react-toastify";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRegUnitLogin } from "@/features/registrationUnit/hooks/useRegUnitAuth";
import Logo from "@/assets/main_logo.svg";

export const Route = createFileRoute("/registration-unit/login")({
  component: RegistrationUnitLoginPage,
});

function RegistrationUnitLoginPage() {
  const navigate = useNavigate();
  const { mutateAsync: login, isPending } = useRegUnitLogin();

  const [uniqueID, setUniqueID] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!uniqueID.trim() || !password) {
      setErrorMsg("Enter your Unique ID and password.");
      return;
    }

    try {
      await login({
        uniqueID: uniqueID.trim().toUpperCase(),
        password,
      });
      toast.success("Welcome to the Registration Unit Desk");
      navigate({ to: "/registration-unit" });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        "Invalid Unique ID or password. Please try again.";
      setErrorMsg(msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f6f9] p-4 font-main">
      <div className="w-full max-w-md rounded-3xl border border-black/5 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src={Logo} alt="DLWYC" className="h-11 w-auto" />
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary-main/10 px-3 py-1 font-grotesk text-xs font-medium text-primary-main">
            <QrCode className="h-3.5 w-3.5" />
            Registration Unit Portal
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-primary-main">
            Officer Sign In
          </h1>
          <p className="mt-1 font-grotesk text-xs text-muted-foreground">
            Sign in with the Unique ID and password provided by the Admin.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-grotesk text-xs text-reddish">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reg-unique-id" className="text-xs font-medium">
              Unique ID
            </Label>
            <div className="relative">
              <UserCheck className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="reg-unique-id"
                value={uniqueID}
                onChange={(e) => setUniqueID(e.target.value)}
                placeholder="e.g. REG-1001"
                className="h-11 rounded-full pl-10 uppercase"
                autoComplete="username"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password" className="text-xs font-medium">
              Password
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-11 rounded-full pl-10 pr-10"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground hover:text-primary-main"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-2 h-11 w-full rounded-full bg-primary text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending ? "Signing in..." : "Sign In to Check-In Desk"}
          </button>
        </form>
      </div>
    </div>
  );
}
