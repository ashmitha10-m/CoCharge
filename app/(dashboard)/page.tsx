
"use client"

import { Suspense, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"

import { MapView } from "@/components/map/MapView"
import { StationCard } from "@/components/station/StationCard"
import { useNearbyStations } from "@/hooks/useNearbyStations"
import { useDefaultVehicle } from "@/hooks/useDefaultVehicle"
import { checkVehicleCompatibility } from "@/lib/vehicle-compatibility"
import { calculateDistance } from "@/hooks/useNearbyStations"
import { Skeleton } from "@/components/ui/Skeleton"

function StationListSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {[1, 2, 3].map((i) => (
        <Skeleton
          key={i}
          className="h-32 w-full rounded-xl"
        />
      ))}
    </div>
  )
}

function SearchBar({
  filter,
  setFilter,
  hasVehicle,
}: {
  filter: string
  setFilter: (value: string) => void
  hasVehicle: boolean
}) {
  const filters = [
    { label: "All Stations", value: "all" },
    { label: "Compatible Only", value: "compatible" },
    { label: "CCS2", value: "CCS2" },
    { label: "CHAdeMO", value: "CHAdeMO" },
    { label: "J1772", value: "J1772" },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute left-1/2 top-4 z-10 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
    >
      <div className="rounded-2xl border border-white/10 bg-[#111318]/90 p-2.5 shadow-lg shadow-black/20 backdrop-blur-xl">
        <div className="flex flex-wrap gap-2">
          {filters
            .filter(
              (item) =>
                item.value !== "compatible" || hasVehicle
            )
            .map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 ${
                  filter === item.value
                    ? "bg-accent text-background shadow-sm"
                    : "border border-white/5 bg-white/[0.04] text-text-secondary hover:border-white/10 hover:bg-white/10 hover:text-text-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
        </div>
      </div>
    </motion.div>
  )
}

export default function DashboardPage() {
  const router = useRouter()

  const { data: stations, isLoading } = useNearbyStations()

  const {
    data: vehicles,
    isLoading: isVehicleLoading,
    error: vehicleError,
  } = useDefaultVehicle()

  const [filter, setFilter] = useState("all")
  const [selectedVehicleId, setSelectedVehicleId] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState("nearest")
  const [availableOnly, setAvailableOnly] = useState(false)

  const selectedVehicle =
    vehicles?.find((vehicle) => vehicle.id === selectedVehicleId) ??
    vehicles?.find((vehicle) => vehicle.is_default) ??
    vehicles?.[0] ??
    null

  const handleStationClick = (stationId: string) => {
    router.push(`/stations/${stationId}`)
  }

  const stationsWithCompatibility = useMemo(
    () =>
      (stations ?? []).map((station) => ({
        station,
        compatibility: selectedVehicle
          ? checkVehicleCompatibility(selectedVehicle, station)
          : null,
        distance: calculateDistance(
          12.9716,
          77.5946,
          station.latitude,
          station.longitude
        ),
      })),
    [stations, selectedVehicle]
  )

  const filteredStations = useMemo(() => {
    let result = stationsWithCompatibility.filter(
      ({ station, compatibility }) => {
        if (filter === "compatible") {
          return compatibility?.status === "compatible"
        }

        if (["CCS2", "CHAdeMO", "J1772"].includes(filter)) {
          return station.connector_types?.includes(filter)
        }

        return true
      }
    )

    const query = searchQuery.trim().toLowerCase()

    if (query) {
      result = result.filter(({ station }) =>
        [
          station.name,
          station.city,
          station.address,
          station.state,
          station.zip,
        ]
          .filter(Boolean)
          .some((value) =>
            value!.toLowerCase().includes(query)
          )
      )
    }

    if (availableOnly) {
      result = result.filter(
        ({ station }) => (station.slots?.length ?? 0) > 0
      )
    }

    result = [...result]

    if (sortBy === "nearest") {
      result.sort((a, b) => a.distance - b.distance)
    } else if (sortBy === "price") {
      result.sort(
        (a, b) =>
          Number(a.station.price_per_kwh) -
          Number(b.station.price_per_kwh)
      )
    } else if (sortBy === "power") {
      result.sort(
        (a, b) =>
          Number(b.station.power_kw) -
          Number(a.station.power_kw)
      )
    }

    return result
  }, [
    stationsWithCompatibility,
    filter,
    searchQuery,
    availableOnly,
    sortBy,
  ])

  const isLoadingPage = isLoading || isVehicleLoading

  const clearFilters = () => {
    setFilter("all")
    setSearchQuery("")
    setAvailableOnly(false)
    setSortBy("nearest")
  }

  return (
    <div className="relative h-[calc(100vh-64px)] w-full overflow-hidden">

      {/* Map */}
      <MapView
        stations={filteredStations.map(({ station }) => station)}
      />

      {/* Connector filter bar */}
      <SearchBar
        filter={filter}
        setFilter={setFilter}
        hasVehicle={!!selectedVehicle}
      />

      {/* Nearby Stations Panel */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="absolute bottom-4 left-3 right-3 z-10 max-h-[60vh] overflow-hidden rounded-2xl border border-white/10 bg-[#111318]/95 shadow-2xl shadow-black/30 backdrop-blur-xl md:left-auto md:right-5 md:top-5 md:bottom-5 md:max-h-none md:w-[410px]"
      >

        {/* Panel Header and Filters */}
        <div className="space-y-4 border-b border-white/10 p-5">

          {/* Heading */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-text-primary">
                Nearby Stations
              </h2>

              <p className="mt-1 text-xs text-text-muted">
                Discover charging stations around you
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-accent/20 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">
              {filteredStations.length} found
            </span>
          </div>

          {/* Search */}
          <input
            type="search"
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
            placeholder="Search station, city or location..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-text-primary placeholder:text-text-muted outline-none transition-all focus:border-accent/60 focus:bg-white/[0.06] focus:ring-2 focus:ring-accent/10"
          />

          {/* Sorting and Availability */}
          <div className="grid grid-cols-2 gap-3">

            <div>
              <label
                htmlFor="station-sort"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Sort stations
              </label>

              <select
                id="station-sort"
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value)
                }
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-text-primary outline-none transition-colors focus:border-accent/60"
              >
                <option value="nearest">Nearest first</option>
                <option value="price">Lowest price</option>
                <option value="power">Highest power</option>
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-text-muted">
                Availability
              </span>

              <label className="flex h-[42px] w-full cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-text-secondary transition-colors hover:bg-white/[0.07]">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(event) =>
                    setAvailableOnly(event.target.checked)
                  }
                  className="h-3.5 w-3.5 accent-current"
                />

                Available only
              </label>
            </div>

          </div>

          {/* Filter Footer */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-text-muted">
              Filter by connector and vehicle
            </span>

            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 text-xs font-semibold text-accent transition-colors hover:text-accent/80 hover:underline"
            >
              Clear filters
            </button>
          </div>

          {/* Vehicle Selection */}
          {selectedVehicle && (
            <div>
              <label
                htmlFor="dashboard-vehicle"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Checking chargers for
              </label>

              <select
                id="dashboard-vehicle"
                value={selectedVehicle.id}
                onChange={(event) =>
                  setSelectedVehicleId(event.target.value)
                }
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-text-primary outline-none transition-colors focus:border-accent/60"
              >
                {(vehicles ?? []).map((vehicle) => (
                  <option
                    key={vehicle.id}
                    value={vehicle.id}
                  >
                    {vehicle.manufacturer} {vehicle.model}
                    {vehicle.variant
                      ? ` - ${vehicle.variant}`
                      : ""}
                    {vehicle.is_default ? " (Default)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

        </div>

        {/* Vehicle Messages */}
        {vehicleError && (
          <p className="px-5 pt-3 text-sm text-red-400">
            Unable to load your vehicles. Showing all stations.
          </p>
        )}

        {!isVehicleLoading && !selectedVehicle && (
          <p className="px-5 pt-3 text-sm text-text-muted">
            Add a vehicle in My Vehicles to check charger compatibility.
          </p>
        )}

        {/* Station List */}
        <div className="max-h-[35vh] overflow-y-auto overscroll-contain md:max-h-[calc(100%-15rem)]">
          <Suspense fallback={<StationListSkeleton />}>
            {isLoadingPage ? (
              <StationListSkeleton />
            ) : (
              <div className="space-y-3 p-4">

                {filteredStations.map(
                  ({ station, compatibility, distance }, i) => (
                    <motion.div
                      key={station.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(0.05 * i, 0.3) }}
                    >
                      <div className="mb-1.5 flex items-center justify-between px-1 text-xs text-text-muted">
                        <span>
                          {distance.toFixed(1)} km away
                        </span>

                        <span>
                          {station.slots?.length ?? 0} available slots
                        </span>
                      </div>

                      <StationCard
                        station={station}
                        compatibility={
                          compatibility
                            ? {
                                status: compatibility.status,
                                reason:
                                  compatibility.status !== "compatible"
                                    ? compatibility.reason
                                    : undefined,
                              }
                            : null
                        }
                        onClick={() =>
                          handleStationClick(station.id)
                        }
                      />
                    </motion.div>
                  )
                )}

                {/* Empty State */}
                {filteredStations.length === 0 && (
                  <div className="py-10 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                      <span className="text-xl">⚡</span>
                    </div>

                    <p className="text-sm font-medium text-text-primary">
                      No stations found
                    </p>

                    <p className="mt-1 text-xs text-text-muted">
                      Try changing your search or filters.
                    </p>

                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-4 rounded-lg bg-accent/10 px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}

              </div>
            )}
          </Suspense>
        </div>

      </motion.div>
    </div>
  )
}
