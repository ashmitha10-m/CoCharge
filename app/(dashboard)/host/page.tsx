
"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { useHostStats } from "@/hooks/useHostStats"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import { Badge } from "@/components/ui/Badge"
import { EarningsChart } from "@/components/host/EarningsChart"
import {
  IndianRupee,
  Zap,
  Star,
  Activity,
  Plus,
  MapPin,
  Clock,
  User,
  Building2,
  TrendingUp,
  BatteryCharging,
  CalendarDays,
  ArrowRight,
  ChevronRight,
  Power,
} from "lucide-react"
import { format } from "date-fns"

function StatCard({
  label,
  value,
  icon: Icon,
  description,
  accent = "text-accent",
}: {
  label: string
  value: string | number
  icon: React.ElementType
  description: string
  accent?: string
}) {
  return (
    <Card className="group relative overflow-hidden border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-accent/30 hover:shadow-lg">
      <div className="flex items-center justify-between gap-3">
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

export default function HostDashboardPage() {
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
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
  } = useHostStats(user?.id ?? null)

  // Fetch host stations
  const {
    data: stations,
    isLoading: stationsLoading,
    isError: stationsError,
  } = useQuery({
    queryKey: ["host-stations", user?.id],
    queryFn: async () => {
      if (!user) return []

      const { data, error } = await supabase
        .from("stations")
        .select("*")
        .eq("host_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      return data ?? []
    },
    enabled: !!user,
  })

  // Fetch recent bookings
  const {
    data: recentBookings,
    isLoading: recentBookingsLoading,
    isError: recentBookingsError,
  } = useQuery({
    queryKey: ["host-recent-bookings", user?.id],
    queryFn: async () => {
      if (!user) return []

      const { data: hostStations, error: stationError } =
        await supabase
          .from("stations")
          .select("id")
          .eq("host_id", user.id)

      if (stationError) throw stationError

      const stationIds = (hostStations ?? []).map(
        (station) => station.id
      )

      if (stationIds.length === 0) return []

      const { data: bookings, error: bookingError } =
        await supabase
          .from("bookings")
          .select(`
            *,
            slot:slots(*),
            station:stations(*)
          `)
          .in("station_id", stationIds)
          .order("created_at", { ascending: false })
          .limit(5)

      if (bookingError) throw bookingError

      const bookingRows = bookings ?? []
      if (bookingRows.length === 0) return []

      const driverIds = [
        ...new Set(
          bookingRows.map((booking) => booking.driver_id)
        ),
      ]

      const { data: profiles, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", driverIds)

      if (profileError) throw profileError

      const profileMap = new Map(
        (profiles ?? []).map((profile) => [
          profile.id,
          profile.full_name,
        ])
      )

      return bookingRows.map((booking) => ({
        ...booking,
        driverName:
          profileMap.get(booking.driver_id) || "Driver",
      }))
    },
    enabled: !!user,
  })

  // Loading
  if (authLoading || statsLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>

        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-52 rounded-2xl" />
      </div>
    )
  }

  // Authentication state
  if (!user) {
    return (
      <Card className="mx-auto max-w-6xl p-8 text-center">
        <p className="font-medium text-text-primary">
          Please sign in to access your host dashboard.
        </p>

        <Button asChild className="mt-4">
          <Link href="/login">Sign In</Link>
        </Button>
      </Card>
    )
  }

  // Statistics error state
  if (statsError) {
    return (
      <Card className="mx-auto max-w-6xl border-red-500/20 p-8 text-center">
        <p className="font-medium text-text-primary">
          Could not load host statistics.
        </p>

        <p className="mt-2 text-sm text-text-secondary">
          Please refresh and try again.
        </p>
      </Card>
    )
  }

  const statCards = [
    {
      label: "Total Earnings",
      value: `₹${(stats?.totalEarnings ?? 0).toFixed(2)}`,
      description: "Lifetime completed earnings",
      icon: IndianRupee,
      accent: "text-green-400",
    },
    {
      label: "Today's Earnings",
      value: `₹${(stats?.todayEarnings ?? 0).toFixed(2)}`,
      description: "Earnings generated today",
      icon: TrendingUp,
      accent: "text-accent",
    },
    {
      label: "This Week",
      value: `₹${(stats?.weeklyEarnings ?? 0).toFixed(2)}`,
      description: "Current week's earnings",
      icon: Activity,
      accent: "text-cyan-400",
    },
    {
      label: "This Month",
      value: `₹${(stats?.monthlyEarnings ?? 0).toFixed(2)}`,
      description: "Current month's earnings",
      icon: CalendarDays,
      accent: "text-accent",
    },
    {
      label: "Completed Bookings",
      value: stats?.completedBookings ?? 0,
      description: "Successfully completed sessions",
      icon: Zap,
    },
    {
      label: "Active Sessions",
      value: stats?.activeSessions ?? 0,
      description: "Currently charging sessions",
      icon: Power,
      accent: "text-cyan-400",
    },
    {
      label: "Total Energy",
      value: `${(stats?.totalKwh ?? 0).toFixed(1)} kWh`,
      description: "Energy delivered to drivers",
      icon: BatteryCharging,
    },
    {
      label: "Average Rating",
      value: (stats?.avgRating ?? 0).toFixed(1),
      description: "Average driver rating",
      icon: Star,
      accent: "text-yellow-400",
    },
  ]

  // Occupancy calculations
  const availableSlots = stats?.availableSlots ?? 0
  const bookedSlots = stats?.bookedSlots ?? 0
  const chargingSlots = stats?.chargingSlots ?? 0

  const totalUpcomingSlots =
    availableSlots + bookedSlots + chargingSlots

  const getSlotPercentage = (count: number) =>
    totalUpcomingSlots > 0
      ? (count / totalUpcomingSlots) * 100
      : 0

  // Booking status colors
  const getStatusVariant = (status: string) => {
    if (status === "completed" || status === "confirmed") {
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

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-lg bg-accent/10 p-2 text-accent">
              <Building2 className="size-4" />
            </span>

            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Host Workspace
            </p>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-text-primary">
            Host Dashboard
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Manage your charging stations, monitor performance and track earnings.
          </p>
        </div>

        <Button asChild className="shrink-0">
          <Link href="/host/stations/new">
            <Plus className="mr-2 size-4" />
            Add Station
          </Link>
        </Button>
      </div>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-text-primary">
            Performance Overview
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Your charging network at a glance.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              description={stat.description}
              icon={stat.icon}
              accent={stat.accent}
            />
          ))}
        </div>
      </section>

      {/* Earnings Chart */}
      <section>
        <Card className="overflow-hidden border-border bg-surface p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                Earnings Overview
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Revenue generated over the last 30 days.
              </p>
            </div>

            <div className="rounded-xl bg-accent/10 p-2.5 text-accent">
              <TrendingUp className="size-5" />
            </div>
          </div>

          <div className="mt-5 h-64">
            <EarningsChart
              data={(stats?.earningsByDay ?? []).map((d) => ({
                date: d.date,
                earnings: d.amount,
              }))}
            />
          </div>
        </Card>
      </section>

      {/* Station Occupancy */}
      <section>
        <Card className="border-border bg-surface p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                Station Occupancy
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Overview of your upcoming charging slots.
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-text-secondary">
                Occupancy Rate
              </p>
              <p className="text-2xl font-bold text-accent">
                {(stats?.occupancyRate ?? 0).toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="mt-6 h-3 overflow-hidden rounded-full bg-background">
            <div className="flex h-full w-full">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{
                  width: `${getSlotPercentage(availableSlots)}%`,
                }}
              />

              <div
                className="h-full bg-blue-500 transition-all"
                style={{
                  width: `${getSlotPercentage(bookedSlots)}%`,
                }}
              />

              <div
                className="h-full bg-amber-500 transition-all"
                style={{
                  width: `${getSlotPercentage(chargingSlots)}%`,
                }}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Available",
                value: availableSlots,
                color: "bg-emerald-500",
                text: "text-emerald-400",
              },
              {
                label: "Booked",
                value: bookedSlots,
                color: "bg-blue-500",
                text: "text-blue-400",
              },
              {
                label: "Charging",
                value: chargingSlots,
                color: "bg-amber-500",
                text: "text-amber-400",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-background p-4"
              >
                <div className="flex items-center gap-2">
                  <span className={`size-2.5 rounded-full ${item.color}`} />
                  <p className="text-sm text-text-secondary">
                    {item.label}
                  </p>
                </div>

                <p className={`mt-3 text-2xl font-bold ${item.text}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {totalUpcomingSlots === 0 && (
            <p className="mt-5 rounded-xl bg-background p-4 text-sm text-text-secondary">
              No upcoming slots available. Add charging slots to see occupancy.
            </p>
          )}
        </Card>
      </section>

      {/* Earnings by Station */}
      <section>
        <Card className="border-border bg-surface p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-accent/10 p-2.5 text-accent">
              <IndianRupee className="size-5" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-text-primary">
                Earnings by Station
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Revenue generated by each charging station.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {(!stats?.earningsByStation ||
              stats.earningsByStation.length === 0) && (
              <div className="rounded-xl border border-dashed border-border bg-background py-10 text-center">
                <IndianRupee className="mx-auto size-8 text-text-secondary" />
                <p className="mt-3 font-medium text-text-primary">
                  No earnings yet
                </p>
                <p className="mt-1 text-sm text-text-secondary">
                  Revenue will appear here after completed charging sessions.
                </p>
              </div>
            )}

            {stats?.earningsByStation.map((station) => (
              <div
                key={station.stationId}
                className="rounded-xl border border-border bg-background p-4 transition-colors hover:border-accent/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-text-primary">
                      {station.stationName}
                    </p>

                    <p className="mt-1 text-sm text-text-secondary">
                      {station.bookings} completed{" "}
                      {station.bookings === 1 ? "booking" : "bookings"}
                    </p>
                  </div>

                  <p className="font-mono text-lg font-bold text-accent">
                    ₹{station.amount.toFixed(2)}
                  </p>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{
                      width: `${
                        stats.totalEarnings > 0
                          ? (station.amount / stats.totalEarnings) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Recent Bookings */}
      <section>
        <Card className="border-border bg-surface p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                Recent Bookings
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Latest reservations across your charging stations.
              </p>
            </div>

            <Button variant="outline" size="sm" asChild>
              <Link href="/host/bookings">
                View All
                <ArrowRight className="ml-2 size-3.5" />
              </Link>
            </Button>
          </div>

          <div className="mt-5 space-y-3">
            {recentBookingsLoading && (
              <>
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </>
            )}

            {recentBookingsError && (
              <p className="rounded-xl bg-background py-8 text-center text-sm text-text-secondary">
                Could not load recent bookings.
              </p>
            )}

            {!recentBookingsLoading &&
              !recentBookingsError &&
              recentBookings?.length === 0 && (
                <div className="rounded-xl border border-dashed border-border bg-background py-10 text-center">
                  <CalendarDays className="mx-auto size-8 text-text-secondary" />
                  <p className="mt-3 font-medium text-text-primary">
                    No bookings yet
                  </p>
                  <p className="mt-1 text-sm text-text-secondary">
                    Reservations will appear here when drivers book your stations.
                  </p>
                </div>
              )}

            {!recentBookingsLoading &&
              !recentBookingsError &&
              recentBookings?.map((booking) => (
                <Link
                  key={booking.id}
                  href={`/host/bookings/${booking.id}`}
                  className="group block rounded-xl border border-border bg-background p-4 transition-all hover:border-accent/40 hover:bg-surface-2"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-2">
                      <p className="truncate font-semibold text-text-primary group-hover:text-accent">
                        {booking.station?.name ?? "Charging Station"}
                      </p>

                      <p className="flex items-center gap-2 text-sm text-text-secondary">
                        <User className="size-4 text-accent" />
                        {booking.driverName}
                      </p>

                      <p className="flex items-center gap-2 text-xs text-text-secondary">
                        <Clock className="size-3.5 text-accent" />
                        {booking.slot?.start_time
                          ? format(
                              new Date(booking.slot.start_time),
                              "PPP 'at' p"
                            )
                          : "Time unavailable"}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                      <span className="font-mono font-bold text-accent">
                        ₹{(
                          Number(booking.amount_cents ?? 0) / 100
                        ).toFixed(2)}
                      </span>

                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusVariant(booking.status)}>
                          {booking.status.charAt(0).toUpperCase() +
                            booking.status.slice(1)}
                        </Badge>

                        <ChevronRight className="size-4 text-text-secondary transition-transform group-hover:translate-x-1 group-hover:text-accent" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </Card>
      </section>

      {/* Your Stations */}
      <section>
        <Card className="border-border bg-surface p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                Your Stations
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Manage your listed charging locations.
              </p>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/host/stations">
                  View All
                  <ArrowRight className="ml-2 size-3.5" />
                </Link>
              </Button>

              <Button size="sm" asChild>
                <Link href="/host/stations/new">
                  <Plus className="mr-1.5 size-3.5" />
                  Add
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {stationsLoading && (
              <>
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </>
            )}

            {stationsError && (
              <p className="rounded-xl bg-background py-8 text-center text-sm text-text-secondary">
                Could not load your stations. Please try again.
              </p>
            )}

            {!stationsLoading &&
              !stationsError &&
              stations?.slice(0, 5).map((station) => (
                <Link
                  key={station.id}
                  href={`/host/stations/${station.id}`}
                  className="group flex flex-col justify-between gap-4 rounded-xl border border-border bg-background p-4 transition-all hover:border-accent/40 hover:bg-surface-2 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                      <Zap className="size-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-text-primary group-hover:text-accent">
                        {station.name}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
                        <MapPin className="size-3.5 shrink-0 text-accent" />
                        <span className="truncate">
                          {station.city ??
                            station.address ??
                            "Location unavailable"}
                        </span>
                      </p>

                      <div className="mt-2">
                        <Badge
                          variant={
                            station.status === "active"
                              ? "success"
                              : "default"
                          }
                        >
                          {station.status === "active"
                            ? "Active"
                            : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <p className="font-mono text-sm font-semibold text-accent">
                      ₹{Number(station.price_per_kwh).toFixed(2)}/kWh
                    </p>

                    <ChevronRight className="size-4 text-text-secondary transition-transform group-hover:translate-x-1 group-hover:text-accent" />
                  </div>
                </Link>
              ))}

            {!stationsLoading &&
              !stationsError &&
              (!stations || stations.length === 0) && (
                <div className="rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center">
                  <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent/10">
                    <Zap className="size-7 text-accent" />
                  </div>

                  <p className="mt-4 font-semibold text-text-primary">
                    No stations listed yet
                  </p>

                  <p className="mt-1 text-sm text-text-secondary">
                    Add your first charging station to start hosting drivers.
                  </p>

                  <Button asChild className="mt-5">
                    <Link href="/host/stations/new">
                      <Plus className="mr-2 size-4" />
                      Add Your First Station
                    </Link>
                  </Button>
                </div>
              )}
          </div>
        </Card>
      </section>
    </div>
  )
}
