
"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import type { Station } from "@/types"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import { Badge } from "@/components/ui/Badge"
import {
  Plus,
  MapPin,
  Zap,
  Building2,
  Star,
  ArrowRight,
  Plug,
  IndianRupee,
  ChevronRight,
  Power,
} from "lucide-react"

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
    <Card className="border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-accent/30 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-text-secondary">
          {label}
        </p>
        <div className="rounded-xl bg-background p-2.5">
          <Icon className={`size-5 ${accent}`} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-text-primary">
        {value}
      </p>

      <p className="mt-1 text-xs text-text-secondary">
        {description}
      </p>
    </Card>
  )
}

export default function HostStationsPage() {
  const supabase = createClient()

  const {
    data: stations,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["host-stations"],
    queryFn: async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) return []

      const { data, error } = await supabase
        .from("stations")
        .select("*")
        .eq("host_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error

      return (data ?? []) as Station[]
    },
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-6xl border-red-500/20 p-8 text-center">
        <p className="font-semibold text-text-primary">
          Could not load your stations
        </p>
        <p className="mt-2 text-sm text-text-secondary">
          Please refresh the page and try again.
        </p>
      </Card>
    )
  }

  const allStations = stations ?? []

  const totalStations = allStations.length

  const activeStations = allStations.filter(
    (station) => station.status === "active"
  ).length

  const totalReviews = allStations.reduce(
    (total, station) => total + Number(station.total_reviews ?? 0),
    0
  )

  const getStatusVariant = (status: string) => {
    if (status === "active") return "success" as const
    if (status === "maintenance") return "warning" as const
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
            My Stations
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Manage your charging locations, availability and station details.
          </p>
        </div>

        <Button asChild className="shrink-0">
          <Link href="/host/stations/new">
            <Plus className="mr-2 size-4" />
            Add Station
          </Link>
        </Button>
      </div>

      {/* Summary Cards */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-text-primary">
            Station Overview
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            A quick look at your charging network.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Stations"
            value={totalStations}
            description="Your listed charging locations"
            icon={Building2}
          />

          <StatCard
            label="Active Stations"
            value={activeStations}
            description="Currently available to drivers"
            icon={Power}
            accent="text-green-400"
          />

          <StatCard
            label="Total Reviews"
            value={totalReviews}
            description="Reviews across all your stations"
            icon={Star}
            accent="text-yellow-400"
          />
        </div>
      </section>

      {/* Station List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              Your Charging Locations
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Select a station to manage its details and availability.
            </p>
          </div>

          <span className="rounded-full border border-accent/20 bg-accent/5 px-3 py-1 text-xs font-semibold text-accent">
            {totalStations} {totalStations === 1 ? "station" : "stations"}
          </span>
        </div>

        {allStations.length === 0 ? (
          <Card className="border-dashed border-border bg-surface px-6 py-16 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-accent/10">
              <MapPin className="size-8 text-accent" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-text-primary">
              No stations listed yet
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-text-secondary">
              List your charging setup and make it available to EV drivers in your area.
            </p>

            <Button asChild className="mt-6">
              <Link href="/host/stations/new">
                <Plus className="mr-2 size-4" />
                Add Your First Station
              </Link>
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {allStations.map((station) => {
              const connectors = station.connector_types ?? []
              const amenities = station.amenities ?? []

              return (
                <Link
                  key={station.id}
                  href={`/host/stations/${station.id}`}
                  className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Card className="h-full overflow-hidden border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">

                    {/* Station Header */}
                    <div className="flex items-start justify-between gap-3 p-5">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                          <Zap className="size-6" />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-text-primary transition-colors group-hover:text-accent">
                            {station.name}
                          </h3>

                          <p className="mt-1 flex items-start gap-1.5 text-sm text-text-secondary">
                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-accent" />
                            <span className="line-clamp-2">
                              {station.address ?? station.city ?? "Location unavailable"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <Badge variant={getStatusVariant(station.status)}>
                        {station.status.charAt(0).toUpperCase() +
                          station.status.slice(1)}
                      </Badge>
                    </div>

                    <div className="border-t border-border px-5 py-4">
                      {/* Station Metrics */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-background p-3">
                          <div className="flex items-center gap-2 text-xs text-text-secondary">
                            <Zap className="size-3.5 text-accent" />
                            Power Output
                          </div>

                          <p className="mt-2 text-lg font-bold text-text-primary">
                            {Number(station.power_kw).toFixed(1)} kW
                          </p>
                        </div>

                        <div className="rounded-xl bg-background p-3">
                          <div className="flex items-center gap-2 text-xs text-text-secondary">
                            <IndianRupee className="size-3.5 text-accent" />
                            Price per Unit
                          </div>

                          <p className="mt-2 text-lg font-bold text-text-primary">
                            ₹{Number(station.price_per_kwh).toFixed(2)}
                            <span className="ml-1 text-xs font-normal text-text-secondary">
                              /kWh
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Connectors */}
                      <div className="mt-4">
                        <div className="mb-2 flex items-center gap-2">
                          <Plug className="size-3.5 text-text-secondary" />
                          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                            Compatible Connectors
                          </p>
                        </div>

                        {connectors.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {connectors.map((connector) => (
                              <span
                                key={connector}
                                className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-text-primary"
                              >
                                {connector}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-text-secondary">
                            No connectors listed
                          </p>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                            <Star className="size-3.5 text-yellow-400" />
                            {Number(station.avg_rating ?? 0).toFixed(1)}
                          </span>

                          <span className="text-xs text-text-secondary">
                            {station.total_reviews ?? 0} reviews
                          </span>

                          {amenities.length > 0 && (
                            <span className="text-xs text-text-secondary">
                              {amenities.length} amenities
                            </span>
                          )}
                        </div>

                        <span className="flex items-center gap-1 text-xs font-semibold text-accent transition-transform group-hover:translate-x-1">
                          Manage
                          <ChevronRight className="size-4" />
                        </span>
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
