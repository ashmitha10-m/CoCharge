
"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createClient } from "@/lib/supabase/client"
import { motion } from "framer-motion"
import {
  Loader2,
  Zap,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { loginSchema, type LoginInput } from "@/lib/validations/auth"

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const supabase = createClient()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  async function onEmailSubmit(data: LoginInput) {
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (error) {
      setError(error.message)
      return
    }

    router.push("/")
    router.refresh()
  }

  async function onGoogleSignIn() {
    setError(null)
    setIsGoogleLoading(true)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/callback`,
      },
    })

    if (error) {
      setError(error.message)
      setIsGoogleLoading(false)
    }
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

      {/* Login Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101114] p-6 shadow-2xl shadow-black/20 sm:p-8">

        {/* Heading */}
        <div className="mb-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/[0.08] px-3 py-1.5">
            <span className="size-1.5 rounded-full bg-accent" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">
              Welcome back
            </span>
          </div>

          <h1 className="mb-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Sign in to CoCharge
          </h1>

          <p className="text-sm leading-6 text-text-secondary">
            Find charging stations, manage bookings and keep your EV moving.
          </p>
        </div>

        {/* Google Sign In */}
        <Button
          type="button"
          variant="outline"
          className="mb-6 w-full"
          onClick={onGoogleSignIn}
          disabled={isGoogleLoading || isSubmitting}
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
              OR CONTINUE WITH EMAIL
            </span>
          </div>
        </div>

        {/* Login Form */}
        <form
          onSubmit={handleSubmit(onEmailSubmit)}
          className="space-y-5"
        >
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-red-500/20 bg-red-500/[0.08] p-3 text-sm text-red-400"
            >
              {error}
            </motion.div>
          )}

          {/* Email */}
          <Input
            {...register("email")}
            type="email"
            placeholder="you@example.com"
            label="Email address"
            error={errors.email?.message}
            autoComplete="email"
          />

          {/* Password */}
          <div className="space-y-2">
            <Input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              label="Password"
              error={errors.password?.message}
              autoComplete="current-password"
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
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="group w-full"
            disabled={isSubmitting || isGoogleLoading}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-5 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in to your account
                <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </form>

        {/* Signup Link */}
        <p className="mt-7 text-center text-sm text-text-secondary">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-accent transition-colors hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>

      {/* Security Footer */}
      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-text-muted">
        <ShieldCheck className="size-4 text-accent" />
        Secure authentication powered by Supabase
      </div>

      <p className="mt-5 text-center text-[10px] tracking-wide text-text-muted">
        COCHARGE · POWERING THE FUTURE OF EV CHARGING
      </p>
    </motion.div>
  )
}
