import { createLazyFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useLogin } from "@/features/auth/hooks/useLogin";
import { fetchUserQueryOptions } from "@/features/auth/hooks/useAuthUser";
import { setAccessToken } from "@/config/api";
import { config } from "@/config/index";
import { FieldError } from "@/components/error/fieldError";
import Logo from "@/assets/main_logo.svg";
import LoginBackground from "@/assets/LoginBackground.png";
import { Eye, EyeOff } from "lucide-react";

export const Route = createLazyFileRoute("/login")({
  component: LoginView,
});

function LoginView() {
  const { redirect, oauthError, oauthToken } = useSearch({ from: "/login" });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const { mutate: login, isPending } = useLogin(redirect);

  useEffect(() => {
    if (oauthError) {
      setGoogleError(oauthError);
      toast.error(oauthError);
    }
  }, [oauthError]);

  useEffect(() => {
    if (!oauthToken) return;
    let cancelled = false;
    (async () => {
      setAccessToken(oauthToken);
      const user = await queryClient
        .fetchQuery({ ...fetchUserQueryOptions(), staleTime: 0 })
        .catch(() => null);
      if (cancelled) return;
      if (!user) {
        setAccessToken(null);
        toast.error("Google sign-in failed. Please use the normal login process.");
        return;
      }
      toast.success("Signed in with Google!");
      const target =
        redirect && redirect.startsWith("/") && !redirect.startsWith("//")
          ? redirect
          : "/dashboard";
      navigate({ to: target });
    })();
    return () => {
      cancelled = true;
    };
  }, [oauthToken, redirect, navigate, queryClient]);

  const handleGoogleLogin = () => {
    const target =
      redirect && redirect.startsWith("/") && !redirect.startsWith("//")
        ? redirect
        : "/dashboard";
    window.location.href = `${config.baseURL}/auth/google?redirect=${encodeURIComponent(target)}`;
  };

  const validate = () => {
    const next = { email: "", password: "" };
    if (!email.trim()) {
      next.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = "Enter a valid email address";
    }
    if (!password) next.password = "Password is required";
    setErrors(next);
    return !next.email && !next.password;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    login({ email: email.trim(), password });
  };

  return (
    <div className="flex min-h-screen font-rubik">
      {/* Left Side */}
      <div className="flex flex-col justify-center items-center w-full lg:w-[40%] px-5 sm:px-12 py-12 bg-white">
        <div className="max-w-sm w-full mx-auto">
          <div className="mb-5">
            <Link to={"/"}>
              <img src={Logo} alt="DLWYC Logo" className="h-10 w-auto" />
            </Link>
          </div>

          <h1 className="text-[25px] font-bold text-primary pt-1 pb-1 mb-4 text-center">
            Welcome Back 👋
          </h1>

          {googleError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {googleError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-2">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-gray-700 mb-[1.5px]"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                placeholder="Example@email.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                }}
                autoComplete="email"
                className={`w-full px-4 py-2.5 border rounded-lg text-sm outline-none transition-all
                  ${
                    errors.email
                      ? "border-red-400 focus:ring-2 focus:ring-red-100 bg-red-50"
                      : "border-gray-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                  }`}
              />
              <FieldError message={errors.email} />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-gray-700 mb-[1.5px]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password)
                      setErrors((p) => ({ ...p, password: "" }));
                  }}
                  autoComplete="current-password"
                  className={`w-full px-4 py-2.5 pr-11 border rounded-lg text-sm outline-none transition-all
                                ${
                                  errors.password
                                    ? "border-red-400 focus:ring-2 focus:ring-red-100 bg-red-50"
                                    : "border-gray-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                                }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <FieldError message={errors.password} />
              <div className="text-right mt-1.5">
                <Link
                  to="/forgotPassword"
                  className="text-xs text-red-600 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-primary-main hover:bg-reddish active:scale-[0.98] text-white py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs uppercase text-gray-400">or</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-gray-200 bg-white py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <p className="text-sm text-center mt-5 text-gray-500">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="text-reddish font-medium hover:underline"
            >
              Sign up
            </Link>
          </p>

          <p className="text-center text-xs text-gray-300 mt-10">
            © {new Date().getFullYear()} All rights reserved
          </p>
        </div>
      </div>

      {/* Right: image */}
      <div className="hidden lg:flex lg:w-[60%] relative overflow-hidden">
        <img
          src={LoginBackground}
          alt=""
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
      </div>
    </div>
  );
}
