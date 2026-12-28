
"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import type { Station } from "@/types"

import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import { SlotManager } from "@/components/host/SlotManager"

import {
  ArrowLeft,
  Pencil,
  Save,
  X,
  Star,
} from "lucide-react"

import Link from "next/link"
import { format } from "date-fns"

const CONNECTOR_TYPES = ["CCS2", "CHAdeMO", "J1772"]

const AMENITIES = [
  { value: "wifi", label: "Wi-Fi" },
  { value: "restroom", label: "Restroom" },
  { value: "coffee", label: "Coffee" },
  { value: "shelter", label: "Shelter" },
  { value: "restaurant", label: "Restaurant" },
  { value: "parking", label: "Parking" },
]

export default function HostStationDetailPage() {
  const params = useParams<{ id: string }>()
  const supabase = createClient()
  const queryClient = useQueryClient()

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    power_kw: "7.4",
    price_per_kwh: "12",
    connector_types: [] as string[],
    amenities: [] as string[],
  })

  // Fetch station details
  const {
    data: station,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["station", params.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stations")
        .select("*")
        .eq("id", params.id)
        .single()

      if (error) throw error

      return data as Station
    },
  })

  // Fetch station reviews
  const {
    data: reviews,
    isLoading: reviewsLoading,
    error: reviewsError,
  } = useQuery({
    queryKey: ["station-reviews", params.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at")
        .eq("station_id", params.id)
        .order("created_at", { ascending: false })

      if (error) throw error

      return data ?? []
    },
    enabled: !!params.id,
  })

  // Start editing station
  const startEditing = () => {
    if (!station) return

    setFormData({
      name: station.name ?? "",
      description: station.description ?? "",
      address: station.address ?? "",
      city: station.city ?? "",
      state: station.state ?? "",
      zip: station.zip ?? "",
      power_kw: String(station.power_kw ?? 7.4),
      price_per_kwh: String(station.price_per_kwh ?? 12),
      connector_types: station.connector_types ?? [],
      amenities: station.amenities ?? [],
    })

    setErrorMessage("")
    setSuccessMessage("")
    setIsEditing(true)
  }

  // Update text and number fields
  const updateField = (
    field: keyof typeof formData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  // Toggle connector types
  const toggleConnector = (connector: string) => {
    setFormData((previous) => ({
      ...previous,
      connector_types: previous.connector_types.includes(connector)
        ? previous.connector_types.filter((item) => item !== connector)
        : [...previous.connector_types, connector],
    }))
  }

  // Toggle amenities
  const toggleAmenity = (amenity: string) => {
    setFormData((previous) => ({
      ...previous,
      amenities: previous.amenities.includes(amenity)
        ? previous.amenities.filter((item) => item !== amenity)
        : [...previous.amenities, amenity],
    }))
  }

  // Save station details
  const handleSave = async () => {
    if (!station) return

    setErrorMessage("")
    setSuccessMessage("")

    if (formData.name.trim().length < 2) {
      setErrorMessage(
        "Station name must contain at least 2 characters."
      )
      return
    }

    if (formData.connector_types.length === 0) {
      setErrorMessage(
        "Select at least one connector type."
      )
      return
    }

    const power = Number(formData.power_kw)
    const price = Number(formData.price_per_kwh)

    if (!Number.isFinite(power) || power < 1 || power > 350) {
      setErrorMessage(
        "Charging power must be between 1 and 350 kW."
      )
      return
    }

    if (!Number.isFinite(price) || price < 0 || price > 100) {
      setErrorMessage(
        "Price must be between ₹0 and ₹100 per kWh."
      )
      return
    }

    setIsSaving(true)

    try {
      const { error } = await supabase
        .from("stations")
        .update({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          address: formData.address.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip: formData.zip.trim() || null,
          power_kw: power,
          price_per_kwh: price,
          connector_types: formData.connector_types,
          amenities: formData.amenities,
        })
        .eq("id", station.id)

      if (error) throw error

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["station", params.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["host-stations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["stations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["nearby-stations"],
        }),
      ])

      setIsEditing(false)
      setSuccessMessage(
        "Station details updated successfully!"
      )
    } catch (error) {
      console.error("Station update failed:", error)

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update station."
      )
    } finally {
      setIsSaving(false)
    }
  }

  // Toggle station availability
  const handleToggleAvailability = async () => {
    if (!station || isUpdatingStatus) return

    const newStatus =
      station.status === "active" ? "inactive" : "active"

    setErrorMessage("")
    setSuccessMessage("")
    setIsUpdatingStatus(true)

    try {
      const { error } = await supabase
        .from("stations")
        .update({ status: newStatus })
        .eq("id", station.id)

      if (error) throw error

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["station", params.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["host-stations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["stations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["nearby-stations"],
        }),
      ])

      setSuccessMessage(
        newStatus === "active"
          ? "Station is now active and available."
          : "Station has been deactivated."
      )
    } catch (error) {
      console.error("Station status update failed:", error)

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update station availability."
      )
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  // Error state
  if (error || !station) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-red-400">
          Unable to load this station. Check that you have access to it.
        </p>

        <Link
          href="/host/stations"
          className="text-cyan-400 hover:underline"
        >
          Back to My Stations
        </Link>
      </div>
    )
  }

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-300"

  return (
    <div className="space-y-6 p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/host/stations">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>

          <h1 className="text-2xl font-semibold">
            {station.name}
          </h1>
        </div>

        {!isEditing && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={handleToggleAvailability}
              disabled={isUpdatingStatus}
            >
              {isUpdatingStatus
                ? "Updating..."
                : station.status === "active"
                  ? "Deactivate Station"
                  : "Activate Station"}
            </Button>

            <Button onClick={startEditing}>
              <Pencil className="mr-2 size-4" />
              Edit Station
            </Button>
          </div>
        )}
      </div>

      {/* Messages */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400"
        >
          {successMessage}
        </div>
      )}

      {/* Edit form */}
      {isEditing && (
        <Card className="space-y-6 p-6">
          <h2 className="text-lg font-semibold">
            Edit Station Details
          </h2>

          {/* Station name */}
          <div>
            <label className={labelClass}>
              Station Name
            </label>

            <input
              className={inputClass}
              value={formData.name}
              onChange={(e) =>
                updateField("name", e.target.value)
              }
            />
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>
              Description
            </label>

            <textarea
              className={inputClass}
              rows={3}
              value={formData.description}
              onChange={(e) =>
                updateField("description", e.target.value)
              }
            />
          </div>

          {/* Address */}
          <div>
            <label className={labelClass}>
              Address
            </label>

            <input
              className={inputClass}
              value={formData.address}
              onChange={(e) =>
                updateField("address", e.target.value)
              }
            />
          </div>

          {/* City and state */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>City</label>

              <input
                className={inputClass}
                value={formData.city}
                onChange={(e) =>
                  updateField("city", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>State</label>

              <input
                className={inputClass}
                value={formData.state}
                onChange={(e) =>
                  updateField("state", e.target.value)
                }
              />
            </div>
          </div>

          {/* ZIP */}
          <div>
            <label className={labelClass}>ZIP Code</label>

            <input
              className={inputClass}
              value={formData.zip}
              onChange={(e) =>
                updateField("zip", e.target.value)
              }
            />
          </div>

          {/* Charging specifications */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Charging Power (kW)
              </label>

              <input
                type="number"
                min="1"
                max="350"
                step="any"
                className={inputClass}
                value={formData.power_kw}
                onChange={(e) =>
                  updateField("power_kw", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>
                Price per kWh (₹)
              </label>

              <input
                type="number"
                min="0"
                max="100"
                step="any"
                className={inputClass}
                value={formData.price_per_kwh}
                onChange={(e) =>
                  updateField("price_per_kwh", e.target.value)
                }
              />
            </div>
          </div>

          {/* Connector types */}
          <div>
            <label className={labelClass}>
              Supported Connector Types
            </label>

            <div className="flex flex-wrap gap-3">
              {CONNECTOR_TYPES.map((connector) => {
                const selected =
                  formData.connector_types.includes(connector)

                return (
                  <button
                    key={connector}
                    type="button"
                    onClick={() => toggleConnector(connector)}
                    className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
                      selected
                        ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                        : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30"
                    }`}
                  >
                    {connector}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Amenities */}
          <div>
            <label className={labelClass}>
              Available Amenities
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {AMENITIES.map((amenity) => {
                const selected =
                  formData.amenities.includes(amenity.value)

                return (
                  <button
                    key={amenity.value}
                    type="button"
                    onClick={() => toggleAmenity(amenity.value)}
                    className={`rounded-lg border px-3 py-3 text-left text-sm transition-colors ${
                      selected
                        ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                        : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30"
                    }`}
                  >
                    <span className="mr-2">
                      {selected ? "✓" : "+"}
                    </span>
                    {amenity.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleSave}
              disabled={isSaving}
            >
              <Save className="mr-2 size-4" />
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>

            <Button
              variant="outline"
              onClick={() => {
                setIsEditing(false)
                setErrorMessage("")
                setSuccessMessage("")
              }}
              disabled={isSaving}
            >
              <X className="mr-2 size-4" />
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Station information */}
      {!isEditing && (
        <Card className="space-y-5 p-6">
          <h2 className="font-medium">
            Station Information
          </h2>

          <p className="text-sm text-gray-400">
            {station.description || "No description added."}
          </p>

          <p className="text-sm text-gray-400">
            {[station.address, station.city, station.state, station.zip]
              .filter(Boolean)
              .join(", ")}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <p className="text-sm">
              Charging Power: {station.power_kw} kW
            </p>

            <p className="text-sm">
              Price: ₹{station.price_per_kwh}/kWh
            </p>

            <p className="text-sm">
              Status:{" "}
              <span
                className={
                  station.status === "active"
                    ? "font-medium text-green-400"
                    : "font-medium text-red-400"
                }
              >
                {station.status === "active" ? "Active" : "Inactive"}
              </span>
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-text-primary">
              Supported Connectors
            </h3>

            <div className="flex flex-wrap gap-2">
              {(station.connector_types ?? []).length > 0 ? (
                station.connector_types.map((connector) => (
                  <span
                    key={connector}
                    className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300"
                  >
                    {connector}
                  </span>
                ))
              ) : (
                <p className="text-sm text-text-muted">
                  No connectors listed.
                </p>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-text-primary">
              Amenities
            </h3>

            <div className="flex flex-wrap gap-2">
              {(station.amenities ?? []).length > 0 ? (
                station.amenities.map((amenity) => (
                  <span
                    key={amenity}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs capitalize text-gray-300"
                  >
                    {amenity}
                  </span>
                ))
              ) : (
                <p className="text-sm text-text-muted">
                  No amenities listed.
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Reviews and Ratings */}
      <Card className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              Reviews & Ratings
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              Feedback shared by drivers who used this station.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />

            <span className="text-2xl font-semibold text-text-primary">
              {Number(station.avg_rating ?? 0).toFixed(1)}
            </span>

            <span className="text-sm text-text-muted">
              / 5
            </span>
          </div>
        </div>

        <p className="text-sm text-text-muted">
          {station.total_reviews ?? 0} total reviews
        </p>

        <div className="border-t border-white/10 pt-4">
          {reviewsLoading ? (
            <p className="text-sm text-text-muted">
              Loading reviews...
            </p>
          ) : reviewsError ? (
            <p className="text-sm text-red-400">
              Unable to load reviews. Please refresh.
            </p>
          ) : !reviews?.length ? (
            <div className="py-8 text-center">
              <Star className="mx-auto h-10 w-10 text-gray-500" />

              <p className="mt-3 font-medium text-text-primary">
                No reviews yet
              </p>

              <p className="mt-1 text-sm text-text-muted">
                Driver reviews will appear here after completed charging sessions.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="border-b border-white/10 pb-5 last:border-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-500"
                          }`}
                        />
                      ))}
                    </div>

                    <span className="text-xs text-text-muted">
                      {format(
                        new Date(review.created_at),
                        "PPP"
                      )}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-text-primary">
                    {review.comment ||
                      "No written feedback provided."}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Slot management */}
      <Card className="p-6">
        <h2 className="mb-4 font-medium">
          Manage Slots
        </h2>

        <SlotManager stationId={station.id} />
      </Card>

    </div>
  )
}
