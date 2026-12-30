
"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import type { BookingWithDetails } from "@/types"
import { Card } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import { Badge } from "@/components/ui/Badge"
import {
  Calendar,
  Clock,
  MapPin,
  ClipboardList,
  Zap,
  Wallet,
  BatteryCharging,
  ArrowRight,
  CheckCircle2,
  Activity,
  CalendarClock,
  ChevronRight,
} from "lucide-react"
import { format } from "date-fns"

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  accent = "text-accent",
}: {
  label: string
  value: string | number
  description: string
  icon: React.ElementType
  accent?: string
}) {
  return (
    <Card className="group relative overflow-hidden border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-accent/30 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-text-secondary">{label}</p>
        <div className="rounded-xl bg-background p-2.5">
          <Icon className={`size-5 ${accent}`} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-text-primary">
        {value}
      </p>

      <p className="mt-1 text-xs text-text-secondary">{description}</p>
    </Card>
  )
}

const getStatusVariant = (status: string) => {
  if (status === "confirmed" || status === "completed") {
    return "success" as const
  }

  if (status === "active" || status === "pending") {
    return "warning" as const
  }

  if (status === "cancelled" || status === "refunded") {
    return "error" as const
  }

  return "default" as const
}

export default function DriverBookingsPage() {
  const supabase = createClient()

  const {
    data: bookings,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["driver-bookings"],
    queryFn: async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) throw new Error("Please log in to view bookings.")
        console.log("HOST USER ID:", user.id)

      const { data, error } = await supabase
        .from("bookings")
        .select(`
          *,
          slot:slots(*),
          station:stations(*)
        `)
        .eq("driver_id", user.id)
        .order("created_at", { ascending: false })

      if (error) {
  console.error("BOOKINGS QUERY ERROR:", error)
  throw error
}

console.log("BOOKINGS FETCHED:", data)
console.log("BOOKINGS COUNT:", data?.length)

      return (data ?? []) as BookingWithDetails[]
    },
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-52 w-full rounded-2xl" />
      </div>
    )
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-6xl border-red-500/20 p-8 text-center">
        <p className="font-semibold text-text-primary">
          Could not load your bookings
        </p>
        <p className="mt-2 text-sm text-text-secondary">
          Please refresh the page and try again.
        </p>
      </Card>
    )
  }

  const allBookings = bookings ?? []
  const now = new Date()

  const totalBookings = allBookings.length

  const confirmedBookings = allBookings.filter(
    (booking) => booking.status === "confirmed"
  ).length

  const activeBookings = allBookings.filter(
    (booking) => booking.status === "active"
  ).length

  const completedBookings = allBookings.filter(
    (booking) => booking.status === "completed"
  ).length

  const energyConsumed = allBookings
    .filter((booking) => booking.status === "completed")
    .reduce(
      (total, booking) => total + Number(booking.kwh_delivered ?? 0),
      0
    )

  // amount_cents stores paise in this project.
  const totalSpending =
    allBookings
      .filter((booking) =>
        ["confirmed", "active", "completed"].includes(booking.status)
      )
      .reduce(
        (total, booking) => total + Number(booking.amount_cents ?? 0),
        0
      ) / 100

  const upcomingBookings = allBookings
    .filter(
      (booking) =>
        booking.status === "confirmed" &&
        booking.slot?.start_time &&
        new Date(booking.slot.start_time) > now
    )
    .sort(
      (a, b) =>
        new Date(a.slot!.start_time).getTime() -
        new Date(b.slot!.start_time).getTime()
    )

  const recentActivity = allBookings
    .filter((booking) =>
      ["completed", "active"].includes(booking.status)
    )
    .slice(0, 3)

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">

      {/* Page Header */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="rounded-lg bg-accent/10 p-2 text-accent">
            <ClipboardList className="size-4" />
          </span>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Driver Activity
          </p>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          My Bookings
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          Track your charging reservations, energy usage and spending.
        </p>
      </div>

      {/* Analytics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-text-primary">
            Your Charging Summary
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            An overview of your activity on CoCharge.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Bookings"
            value={totalBookings}
            description="All booking records"
            icon={ClipboardList}
          />

          <StatCard
            label="Energy Consumed"
            value={`${energyConsumed.toFixed(2)} kWh`}
            description="From completed sessions"
            icon={BatteryCharging}
            accent="text-cyan-400"
          />

          <StatCard
            label="Total Spending"
            value={`₹${totalSpending.toFixed(2)}`}
            description="Confirmed, active and completed"
            icon={Wallet}
            accent="text-green-400"
          />

          <StatCard
            label="Upcoming Bookings"
            value={upcomingBookings.length}
            description="Confirmed future reservations"
            icon={CalendarClock}
          />
        </div>
      </section>

      {/* Booking Status Overview */}
      <section>
        <Card className="overflow-hidden border-border bg-surface p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-text-primary">
                Booking Overview
              </h2>
              <p className="mt-1 text-xs text-text-secondary">
                Current status of your reservations
              </p>
            </div>
            <Activity className="size-5 text-accent" />
          </div>

          <div className="grid grid-cols-3 divide-x divide-border">
            <div className="px-2 text-center">
              <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-xl bg-green-500/10">
                <CheckCircle2 className="size-4 text-green-400" />
              </div>
              <p className="text-2xl font-bold text-green-400">
                {confirmedBookings}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Confirmed
              </p>
            </div>

            <div className="px-2 text-center">
              <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-xl bg-cyan-500/10">
                <Zap className="size-4 text-cyan-400" />
              </div>
              <p className="text-2xl font-bold text-cyan-400">
                {activeBookings}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Active
              </p>
            </div>

            <div className="px-2 text-center">
              <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-xl bg-accent/10">
                <ClipboardList className="size-4 text-accent" />
              </div>
              <p className="text-2xl font-bold text-accent">
                {completedBookings}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Completed
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Upcoming Bookings */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              Upcoming Bookings
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Your next scheduled charging sessions.
            </p>
          </div>

          <span className="rounded-full border border-accent/20 bg-accent/5 px-3 py-1 text-xs font-semibold text-accent">
            {upcomingBookings.length} upcoming
          </span>
        </div>

        {upcomingBookings.length === 0 ? (
          <Card className="border-dashed border-border bg-surface p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-background">
              <Calendar className="size-6 text-text-secondary" />
            </div>
            <p className="mt-3 font-semibold text-text-primary">
              No upcoming bookings
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              Your confirmed future reservations will appear here.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {upcomingBookings.slice(0, 3).map((booking) => (
              <Link
                key={booking.id}
                href={`/bookings/${booking.id}`}
                className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Card className="h-full border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                        <Zap className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-text-primary">
                          {booking.station?.name ?? "Charging Station"}
                        </h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Scheduled charging session
                        </p>
                      </div>
                    </div>

                    <Badge variant="success">Confirmed</Badge>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Calendar className="size-4 text-accent" />
                      {format(
                        new Date(booking.slot!.start_time),
                        "dd MMM yyyy"
                      )}
                      <span className="text-text-secondary/50">·</span>
                      <Clock className="size-4 text-accent" />
                      {format(
                        new Date(booking.slot!.start_time),
                        "p"
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent transition-transform group-hover:translate-x-1">
                      View Details
                      <ArrowRight className="size-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary">
            Recent Charging Activity
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Your latest active and completed charging sessions.
          </p>
        </div>

        {recentActivity.length === 0 ? (
          <Card className="border-dashed border-border bg-surface p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-background">
              <Zap className="size-6 text-text-secondary" />
            </div>
            <p className="mt-3 text-sm text-text-secondary">
              Your completed and active charging sessions will appear here.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 lg:grid-cols-3">
            {recentActivity.map((booking) => (
              <Link
                key={booking.id}
                href={`/bookings/${booking.id}`}
                className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Card className="h-full border-border bg-surface p-5 transition-all duration-200 hover:border-accent/40 hover:bg-surface-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                      <BatteryCharging className="size-5" />
                    </div>
                    <Badge variant={getStatusVariant(booking.status)}>
                      {booking.status}
                    </Badge>
                  </div>

                  <h3 className="mt-4 truncate font-semibold text-text-primary">
                    {booking.station?.name ?? "Charging Station"}
                  </h3>

                  <p className="mt-2 text-sm text-text-secondary">
                    {booking.kwh_delivered != null
                      ? `${Number(booking.kwh_delivered).toFixed(2)} kWh delivered`
                      : "Energy details unavailable"}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs text-text-secondary">
                      View session
                    </span>
                    <ChevronRight className="size-4 text-accent transition-transform group-hover:translate-x-1" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* All Bookings */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              All Bookings
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Your complete reservation history.
            </p>
          </div>

          <span className="text-xs text-text-secondary">
            {totalBookings} records
          </span>
        </div>

        {!allBookings.length ? (
          <Card className="border-dashed border-border bg-surface px-6 py-14 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-background">
              <Calendar className="size-7 text-text-secondary" />
            </div>
            <h3 className="mt-4 font-semibold text-text-primary">
              No bookings yet
            </h3>
            <p className="mt-1 text-sm text-text-secondary">
              Your charging reservations will appear here.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {allBookings.map((booking) => {
              const amountRupees =
                Number(booking.amount_cents ?? 0) / 100

              return (
                <Link
                  key={booking.id}
                  href={`/bookings/${booking.id}`}
                  className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Card className="border-border bg-surface p-5 transition-all duration-200 hover:border-accent/40 hover:bg-surface-2">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      {/* Station information */}
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                          <Zap className="size-5" />
                        </div>

                        <div className="min-w-0 space-y-2">
                          <h3 className="truncate font-semibold text-text-primary transition-colors group-hover:text-accent">
                            {booking.station?.name ?? "Charging Station"}
                          </h3>

                          {booking.station?.address && (
                            <p className="flex items-start gap-1.5 text-sm text-text-secondary">
                              <MapPin className="mt-0.5 size-3.5 shrink-0 text-accent" />
                              <span className="line-clamp-1">
                                {booking.station.address}
                              </span>
                            </p>
                          )}

                          <p className="flex items-center gap-1.5 text-sm text-text-secondary">
                            <Clock className="size-3.5 shrink-0 text-accent" />
                            {booking.slot?.start_time
                              ? format(
                                  new Date(booking.slot.start_time),
                                  "dd MMM yyyy 'at' p"
                                )
                              : "Time unavailable"}
                          </p>

                          <p className="text-xs text-text-secondary/70">
                            Booking ID:{" "}
                            {booking.id.slice(0, 8).toUpperCase()}
                          </p>
                        </div>
                      </div>

                      {/* Booking amount and status */}
                      <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                        <div className="text-right">
                          <p className="text-xs text-text-secondary">
                            Booking Amount
                          </p>
                          <p className="mt-1 font-mono text-lg font-bold text-accent">
                            ₹{amountRupees.toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <Badge variant={getStatusVariant(booking.status)}>
                            {booking.status.charAt(0).toUpperCase() +
                              booking.status.slice(1)}
                          </Badge>

                          <ArrowRight className="size-4 text-text-secondary transition-all group-hover:translate-x-1 group-hover:text-accent" />
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
