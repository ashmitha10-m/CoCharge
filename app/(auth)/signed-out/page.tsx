
"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Zap, Check, ArrowRight } from "lucide-react"

export default function SignedOutPage() {
  const router = useRouter()

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.replace("/login")
    }, 3000)

    return () => clearTimeout(timeout)
  }, [router])

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="mx-auto flex w-full max-w-md flex-col items-center text-center"
    >
      {/* Brand */}
      <div className="mb-10 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl border border-accent/20 bg-accent/15">
          <Zap className="size-6 fill-accent/20 text-accent" />
        </div>
        <span className="text-xl font-bold tracking-tight text-text-primary">
          CoCharge
        </span>
      </div>

      {/* Success Icon */}
      <div className="relative mb-7">
        <div className="absolute inset-0 scale-150 rounded-full bg-accent/10 blur-2xl" />

        <div className="relative flex size-24 items-center justify-center rounded-full border border-accent/20 bg-accent/10">
          <div className="flex size-14 items-center justify-center rounded-full bg-accent/15">
            <Check className="size-8 text-accent" strokeWidth={2.5} />
          </div>
        </div>
      </div>

      {/* Message */}
      <h1 className="mb-3 text-3xl font-bold tracking-tight text-text-primary">
        You&apos;re all signed out!
      </h1>

      <p className="mb-8 max-w-sm text-sm leading-6 text-text-secondary">
        Your CoCharge session has ended successfully.
        Thanks for being part of the EV charging network.
        We&apos;ll see you again soon!
      </p>

      {/* Login Button */}
      <Link
        href="/login"
        className="group flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-black transition-all duration-200 hover:brightness-110"
      >
        Sign in again
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
      </Link>

      {/* Redirect Message */}
      <p className="mt-5 text-xs text-text-muted">
        Redirecting you to login in a moment...
      </p>

      {/* Footer */}
      <div className="mt-12 flex items-center gap-2 text-xs text-text-muted">
        <Zap className="size-3 text-accent" />
        CoCharge · Powering connections
      </div>
    </motion.div>
  )
}
