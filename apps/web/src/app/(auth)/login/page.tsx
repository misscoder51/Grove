"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type LoginInput, loginSchema } from "@grove/shared";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    const result = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      setServerError("Incorrect email or password.");
      return;
    }

    router.replace("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#121110] px-6 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-8">
          <p className="text-[20px] font-semibold text-[#E8E0D6]">grove</p>
          <p className="mt-0.5 text-[13px] text-[#9C9490]">Grow together. Quietly.</p>
        </div>

        <div className="rounded-[10px] bg-[#1C1A18] p-6 sm:p-8">
          <h1 className="text-[24px] font-semibold leading-[1.3] text-[#E8E0D6]">
            Welcome back
          </h1>
          <p className="mt-1.5 text-[13px] text-[#9C9490]">
            Return to your desk.
          </p>

          {serverError ? (
            <div
              role="alert"
              className="mt-5 rounded-[6px] border-l-[3px] border-[#B07070] bg-[rgba(176,112,112,0.12)] px-3.5 py-2.5 text-[13px] text-[#E8E0D6]"
            >
              {serverError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-[13px] font-medium text-[#9C9490]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
                className="h-11 w-full rounded-[6px] border border-[#2E2A27] bg-[#121110] px-3.5 text-[15px] text-[#E8E0D6] placeholder-[#6B6360] outline-none transition-colors focus:border-[#D4A574]"
              />
              {errors.email ? (
                <p className="mt-1.5 text-[11px] font-medium text-[#B07070]">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-[13px] font-medium text-[#9C9490]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Your password"
                  {...register("password")}
                  className="h-11 w-full rounded-[6px] border border-[#2E2A27] bg-[#121110] pl-3.5 pr-11 text-[15px] text-[#E8E0D6] placeholder-[#6B6360] outline-none transition-colors focus:border-[#D4A574]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#9C9490] hover:text-[#E8E0D6]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="mt-1.5 text-[11px] font-medium text-[#B07070]">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex h-11 w-full items-center justify-center rounded-[10px] bg-[#D4A574] text-[13px] font-medium text-[#121110] transition-colors duration-150 hover:bg-[#DFB78D] active:scale-[0.98] disabled:opacity-40"
            >
              {isSubmitting ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#9C9490]">
            New to Grove?{" "}
            <Link href="/signup" className="font-medium text-[#D4A574] hover:text-[#B8845A]">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
