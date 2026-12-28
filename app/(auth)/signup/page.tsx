
"use client"

import { useState } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createClient } from "@/lib/supabase/client"
import { motion } from "framer-motion"
import {
  Loader2,
  CarFront,
  Zap,
  Users,
  Check,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Mail,
} from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { signupSchema, type SignupInput } from "@/lib/validations/auth"

const roleOptions = [
  {
    value: "driver",
    label: "Driver",
    description: "Discover charging stations and book slots.",
    icon: CarFront,
  },
  {
    value: "host",
    label: "Host",
    description: "List your charging station and earn from it.",
    icon: Zap,
  },
  {
    value: "both",
    label: "Both",
    description: "Charge your EV and host your own station.",
    icon: Users,
  },
] as const

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const supabase = createClient()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: "driver",
    },
  })

  const selectedRole = watch("role")

  async function onEmailSubmit(data: SignupInput) {
    setError(null)

    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName,
          role: data.role,
        },
        emailRedirectTo: `${window.location.origin}/callback`,
      },
    })

    if (error) {
      setError(error.message)
      return
    }

    setSuccess(true)
  }

  async function onGoogleSignIn() {
    setError(null)
    setIsGoogleLoading(true)

    const redirectTo = new URL("/callback", window.location.origin)
    redirectTo.searchParams.set("role", selectedRole)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectTo.toString(),
      },
    })

    if (error) {
      setError(error.message)
      setIsGoogleLoading(false)
    }
  }

  // Email confirmation screen
  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mx-auto w-full max-w-md text-center"
      >
        {/* Brand */}
        <div className="mb-10 flex items-center justify-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl border border-accent/20 bg-accent/15">
            <Zap className="size-6 fill-accent/20 text-accent" />
          </div>
          <span className="text-xl font-bold text-text-primary">
            CoCharge
          </span>
        </div>

        {/* Success icon */}
        <div className="relative mx-auto mb-7 flex size-24 items-center justify-center rounded-full border border-accent/20 bg-accent/10">
          <div className="absolute inset-0 scale-150 rounded-full bg-accent/10 blur-2xl" />
          <Mail className="relative size-10 text-accent" />
          <div className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border-4 border-background bg-accent">
            <Check className="size-4 text-black" />
          </div>
        </div>

        <h1 className="mb-3 text-2xl font-bold text-text-primary sm:text-3xl">
          Check your email
        </h1>

        <p className="mb-8 text-sm leading-6 text-text-secondary">
          Your CoCharge account is almost ready! We&apos;ve sent you a
          confirmation link. Open your email and click the link to activate
          your account.
        </p>

        <Link href="/login" className="block">
          <Button variant="outline" className="w-full">
            Back to sign in
          </Button>
        </Link>

        <p className="mt-8 text-xs text-text-muted">
          COCHARGE · POWERING THE FUTURE OF EV CHARGING
        </p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto w-full max-w-md"
    >
      {/* Brand */}
      <div className="mb-8 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl border border-accent/20 bg-accent/15 shadow-lg shadow-accent/10">
          <Zap className="size-6 fill-accent/20 text-accent" />
        </div>

        <div>
          <h2 className="text-lg font-bold tracking-tight text-text-primary">
            CoCharge
          </h2>
          <p className="text-[10px] font-medium tracking-[0.16em] text-text-muted">
            EV CHARGING NETWORK
          </p>
        </div>
      </div>

      {/* Registration Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101114] p-6 shadow-2xl shadow-black/20 sm:p-8">
        {/* Heading */}
        <div className="mb-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/[0.08] px-3 py-1.5">
            <span className="size-1.5 rounded-full bg-accent" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">
              Get started
            </span>
          </div>

          <h1 className="mb-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Create your account
          </h1>

          <p className="text-sm leading-6 text-text-secondary">
            Join the CoCharge network and make EV charging more accessible.
          </p>
        </div>

        {/* Role Selection */}
        <div className="mb-7">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-text-primary">
              How will you use CoCharge?
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              Choose your role. You can select both.
            </p>
          </div>

          <div className="space-y-2">
            {roleOptions.map((option) => {
              const Icon = option.icon
              const isSelected = selectedRole === option.value

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    setValue("role", option.value, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  disabled={isSubmitting || isGoogleLoading}
                  aria-pressed={isSelected}
                  className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 disabled:opacity-60 ${
                    isSelected
                      ? "border-accent/50 bg-accent/[0.08] shadow-sm shadow-accent/[0.05]"
                      : "border-white/[0.07] bg-white/[0.015] hover:border-white/[0.15] hover:bg-white/[0.035]"
                  }`}
                >
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isSelected
                        ? "bg-accent/15 text-accent"
                        : "bg-white/[0.05] text-text-secondary group-hover:text-text-primary"
                    }`}
                  >
                    <Icon className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text-primary">
                      {option.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-text-secondary">
                      {option.description}
                    </p>
                  </div>

                  <div
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                      isSelected
                        ? "border-accent bg-accent text-black"
                        : "border-white/20"
                    }`}
                  >
                    {isSelected && <Check className="size-3.5" />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 rounded-xl border border-red-500/20 bg-red-500/[0.08] p-3 text-sm text-red-400"
          >
            {error}
          </motion.div>
        )}

        {/* Google Sign Up */}
        <Button
          type="button"
          variant="outline"
          className="mb-6 w-full"
          onClick={onGoogleSignIn}
          disabled={isSubmitting || isGoogleLoading}
        >
          {isGoogleLoading ? (
            <Loader2 className="mr-2 size-5 animate-spin" />
          ) : (
            <svg
              className="mr-2 size-5"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}

          {isGoogleLoading ? "Connecting..." : "Continue with Google"}
        </Button>

        {/* Divider */}
        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/[0.08]" />
          </div>

          <div className="relative flex justify-center text-xs">
            <span className="bg-[#101114] px-3 text-text-muted">
              OR SIGN UP WITH EMAIL
            </span>
          </div>
        </div>

        {/* Email Registration Form */}
        <form onSubmit={handleSubmit(onEmailSubmit)} className="space-y-5">
          <Input
            {...register("fullName")}
            type="text"
            placeholder="Your full name"
            label="Full name"
            error={errors.fullName?.message}
            autoComplete="name"
          />

          <Input
            {...register("email")}
            type="email"
            placeholder="you@example.com"
            label="Email address"
            error={errors.email?.message}
            autoComplete="email"
          />

          <div className="space-y-2">
            <Input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              label="Password"
              error={errors.password?.message}
              autoComplete="new-password"
            />

            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              className="flex items-center gap-1.5 text-xs text-text-muted transition-colors hover:text-accent"
            >
              {showPassword ? (
                <EyeOff className="size-3.5" />
              ) : (
                <Eye className="size-3.5" />
              )}
              {showPassword ? "Hide password" : "Show password"}
            </button>

            <p className="text-[11px] leading-5 text-text-muted">
              At least 8 characters, including uppercase, lowercase and a number.
            </p>
          </div>

          <Button
            type="submit"
            className="group w-full"
            disabled={isSubmitting || isGoogleLoading}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-5 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create account
                <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </form>

        {/* Login Link */}
        <p className="mt-7 text-center text-sm text-text-secondary">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-accent transition-colors hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>

      {/* Footer */}
      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-text-muted">
        <ShieldCheck className="size-4 text-accent" />
        Secure account creation powered by Supabase
      </div>

      <p className="mt-5 text-center text-[10px] tracking-wide text-text-muted">
        COCHARGE · POWERING THE FUTURE OF EV CHARGING
      </p>
    </motion.div>
  )
}
