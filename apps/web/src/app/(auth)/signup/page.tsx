"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type SignUpInput, signUpSchema } from "@grove/shared";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { authClient } from "@/lib/auth-client";

function getPasswordStrength(password: string): {
  label: "Weak" | "Fair" | "Strong";
  color: string;
  width: string;
} {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;

  if (score >= 4) {
    return { label: "Strong", color: "bg-[#8BA888] text-[#8BA888]", width: "w-full" };
  }
  if (score >= 2) {
    return { label: "Fair", color: "bg-[#C9A86C] text-[#C9A86C]", width: "w-2/3" };
  }
  return { label: "Weak", color: "bg-[#9C9490] text-[#9C9490]", width: "w-1/3" };
}

export default function SignUpPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const passwordValue = watch("password") ?? "";
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = async (values: SignUpInput) => {
    setServerError(null);
    const result = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      setServerError(result.error.message ?? "Unable to create account.");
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
            Create your account
          </h1>
          <p className="mt-1.5 text-[13px] text-[#9C9490]">
            A quiet place for steady, witnessed work.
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
                htmlFor="name"
                className="mb-2 block text-[13px] font-medium text-[#9C9490]"
              >
                Display name
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                {...register("name")}
                className="h-11 w-full rounded-[6px] border border-[#2E2A27] bg-[#121110] px-3.5 text-[15px] text-[#E8E0D6] placeholder-[#6B6360] outline-none transition-colors focus:border-[#D4A574]"
              />
              {errors.name ? (
                <p className="mt-1.5 text-[11px] font-medium text-[#B07070]">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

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
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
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
              {passwordValue.length > 0 ? (
                <div className="mt-2">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#262320]">
                    <div
                      className={`h-full transition-all duration-200 ${strength.width} ${strength.color.split(" ")[0]}`}
                    />
                  </div>
                  <p className={`mt-1 text-[11px] font-medium ${strength.color.split(" ")[1]}`}>
                    Strength: {strength.label}
                  </p>
                </div>
              ) : null}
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
              {isSubmitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#9C9490]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#D4A574] hover:text-[#B8845A]">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
