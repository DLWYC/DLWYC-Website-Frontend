import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { useAdminLogin } from "@/features/admin/hooks/useAdminAuth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import Logo from "@/assets/main_logo.svg";

export const Route = createFileRoute("/admin/login")({
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const login = useAdminLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await login.mutateAsync({ email, password });
      toast.success("Welcome back, Admin");
      navigate({ to: "/admin" });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Invalid admin credentials");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f6f9] p-4 font-header">
      <div className="w-full max-w-md rounded-3xl border border-black/5 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <img src={Logo} alt="DLWYC" className="h-9 w-auto" />
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-main/10 px-3 py-1 font-grotesk text-xs font-medium text-primary-main">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Portal
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight">
          Admin Sign In
        </h1>
        <p className="mt-1 font-grotesk text-sm text-muted-foreground">
          Sign in to manage campers, events, hostels, and families.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Email</Label>
            <Input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gmail.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <Button
            type="submit"
            disabled={login.isPending}
            className="w-full rounded-full bg-primary py-5 text-white hover:bg-primary/90"
          >
            {login.isPending ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
