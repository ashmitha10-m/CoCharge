
"use client"

import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Card } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import {
  User,
  Mail,
  ShieldCheck,
  CalendarDays,
  BadgeCheck,
  UserRound,
  AtSign,
} from "lucide-react"

export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()

  const {
    data: authData,
    isLoading: authLoading,
  } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser()
      if (error) throw error
      return data
    },
  })

  const user = authData?.user

  const {
    data: profile,
    isLoading: profileLoading,
    isError,
  } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .single()

      if (error) throw error
      return data
    },
    enabled: !!user?.id,
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login")
    }
  }, [user, authLoading, router])

  if (authLoading || (user && profileLoading)) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (!user) return null

  if (isError || !profile) {
    return (
      <div className="mx-auto max-w-5xl">
        <Card className="border-red-500/20 p-8 text-center">
          <User className="mx-auto size-10 text-text-muted" />
          <h2 className="mt-4 font-semibold text-text-primary">
            Unable to load your profile
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            Please refresh the page and try again.
          </p>
        </Card>
      </div>
    )
  }

  const fullName = profile.full_name || user.email?.split("@")[0] || "User"

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0].toUpperCase())
    .join("")

  const role = profile.role || "driver"

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      })
    : "Not available"

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-10">

      {/* Page Header */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="rounded-lg bg-accent/10 p-2 text-accent">
            <UserRound className="size-4" />
          </span>

          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Account Settings
          </p>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          View your personal information and account details.
        </p>
      </div>

      {/* Profile Hero */}
      <Card className="relative overflow-hidden border-border bg-surface">
        <div className="absolute right-0 top-0 size-64 rounded-full bg-accent/5 blur-3xl" />

        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-accent/20 bg-accent/10 text-2xl font-bold text-accent">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={fullName}
                className="size-full object-cover"
              />
            ) : (
              initials || <User className="size-9" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-text-primary">
                {fullName}
              </h2>

              <span className="flex items-center gap-1 rounded-full border border-green-500/20 bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-400">
                <BadgeCheck className="size-3.5" />
                Active Account
              </span>
            </div>

            <p className="mt-2 flex items-center gap-2 text-sm text-text-secondary">
              <Mail className="size-4 shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-accent/10 px-3 py-1 text-xs font-semibold capitalize text-accent">
                {role}
              </span>

              <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                <CalendarDays className="size-3.5" />
                Member since {memberSince}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Account Information */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary">
            Personal Information
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Information associated with your CoCharge account.
          </p>
        </div>

        <Card className="divide-y divide-border border-border bg-surface">
          <div className="flex items-center gap-4 p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <User className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-secondary">
                Full Name
              </p>
              <p className="mt-1 truncate font-medium text-text-primary">
                {fullName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <AtSign className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-secondary">
                Email Address
              </p>
              <p className="mt-1 truncate font-medium text-text-primary">
                {user.email}
              </p>
            </div>

            <span className="hidden rounded-full border border-green-500/20 bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-400 sm:block">
              Registered
            </span>
          </div>

          <div className="flex items-center gap-4 p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <ShieldCheck className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-secondary">
                Account Role
              </p>
              <p className="mt-1 font-medium capitalize text-text-primary">
                {role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <CalendarDays className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-secondary">
                Account Created
              </p>
              <p className="mt-1 font-medium text-text-primary">
                {memberSince}
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Account Security */}
      <Card className="border-accent/20 bg-accent/5 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <ShieldCheck className="size-6" />
          </div>

          <div>
            <h3 className="font-semibold text-text-primary">
              Your account is protected
            </h3>

            <p className="mt-1 text-sm leading-relaxed text-text-secondary">
              Your account authentication and personal information are managed
              securely through CoCharge's authentication system.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
