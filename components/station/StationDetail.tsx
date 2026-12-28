
"use client"

import { useMemo } from "react"

import {
  MapPin,
  Zap,
  Wifi,
  Coffee,
  Bath,
  Star,
  Clock,
  Car,
  ParkingCircle,
  ShieldCheck,
  Plug,
  CalendarDays,
} from "lucide-react"

import type { ElementType } from "react"

import type { Station, Slot, Profile, Review } from "@/types"

import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { ConnectorBadge } from "@/components/ui/ConnectorBadge"

import { format } from "date-fns"

const AMENITY_ICONS: Record<string, ElementType> = {
  wifi: Wifi,
  coffee: Coffee,
  restroom: Bath,
  parking: ParkingCircle,
  shelter: ShieldCheck,
  restaurant: Coffee,
}

interface ReviewWithDriver extends Review {
  driver?: Pick<Profile, "id" | "full_name" | "avatar_url">
}

interface StationDetailProps {
  station: Station
  slots?: Slot[]
  reviews?: ReviewWithDriver[]
  onBookClick?: () => void
}

export function StationDetail({
  station,
  slots = [],
  reviews = [],
  onBookClick,
}: StationDetailProps) {
  const upcomingSlots = useMemo(() => {
    const now = new Date()

    return slots
      .filter(
        (slot) =>
          slot.status === "available" &&
          new Date(slot.start_time) > now
      )
      .sort(
        (a, b) =>
          new Date(a.start_time).getTime() -
          new Date(b.start_time).getTime()
      )
  }, [slots])

  const displayedSlots = upcomingSlots.slice(0, 6)

  return (
    <div className="space-y-6">

      {/* Station Header */}
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {station.status === "active"
              ? "Active Station"
              : station.status}
          </Badge>

          {station.avg_rating != null && (
            <Badge
              variant="secondary"
              className="flex items-center gap-1"
            >
              <Star className="h-3 w-3 fill-current" />
              {station.avg_rating.toFixed(1)}
            </Badge>
          )}
        </div>

        <h1 className="text-2xl font-semibold text-text-primary sm:text-3xl">
          {station.name}
        </h1>

        {station.description && (
          <p className="mt-2 text-text-secondary">
            {station.description}
          </p>
        )}
      </div>

      {/* Address */}
      {station.address && (
        <div className="flex items-start gap-3 rounded-xl border border-border p-4">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-text-muted" />

          <div>
            <p className="font-medium text-text-primary">
              {station.address}
            </p>

            {(station.city || station.state || station.zip) && (
              <p className="mt-1 text-sm text-text-muted">
                {[station.city, station.state, station.zip]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Station Specifications */}
      <div>
        <h2 className="mb-3 font-semibold text-text-primary">
          Charging specifications
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border p-4">
            <Zap className="mb-2 h-5 w-5 text-accent" />
            <p className="text-xs text-text-muted">
              Charging power
            </p>
            <p className="mt-1 text-lg font-semibold">
              {station.power_kw} kW
            </p>
          </div>

          <div className="rounded-xl border border-border p-4">
            <Plug className="mb-2 h-5 w-5 text-accent" />
            <p className="text-xs text-text-muted">
              Connectors
            </p>
            <p className="mt-1 text-lg font-semibold">
              {station.connector_types.length}
            </p>
          </div>

          <div className="rounded-xl border border-border p-4">
            <CalendarDays className="mb-2 h-5 w-5 text-accent" />
            <p className="text-xs text-text-muted">
              Available slots
            </p>
            <p className="mt-1 text-lg font-semibold">
              {upcomingSlots.length}
            </p>
          </div>
        </div>
      </div>

      {/* Connector Types */}
      <div>
        <h2 className="mb-3 font-semibold text-text-primary">
          Supported connectors
        </h2>

        {station.connector_types.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {station.connector_types.map((connector) => (
              <ConnectorBadge
                key={connector}
                type={connector}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-text-muted">
            Connector information is not available.
          </p>
        )}
      </div>

      {/* Amenities */}
      <div>
        <h2 className="mb-3 font-semibold text-text-primary">
          Station amenities
        </h2>

        {station.amenities.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {station.amenities.map((amenity) => {
              const Icon =
                AMENITY_ICONS[amenity.toLowerCase()] ?? Car

              return (
                <div
                  key={amenity}
                  className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm"
                >
                  <Icon className="h-4 w-4 shrink-0 text-text-muted" />
                  <span className="capitalize">
                    {amenity.replace(/_/g, " ")}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-text-muted">
            No amenities listed for this station.
          </p>
        )}
      </div>

      {/* Pricing and Rating */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-sm text-text-muted">
            Charging price
          </p>

          <p className="mt-2 font-mono text-2xl font-semibold text-accent">
            ₹{station.price_per_kwh.toFixed(2)}
            <span className="text-base font-normal text-text-muted">
              {" "}/kWh
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-sm text-text-muted">
            Customer rating
          </p>

          {station.avg_rating != null ? (
            <div className="mt-2 flex items-center gap-2">
              <Star className="h-5 w-5 fill-accent-amber text-accent-amber" />

              <span className="text-2xl font-semibold">
                {station.avg_rating.toFixed(1)}
              </span>

              <span className="text-sm text-text-muted">
                ({station.total_reviews} reviews)
              </span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-text-muted">
              No reviews yet
            </p>
          )}
        </div>
      </div>

      {/* Customer Reviews */}
      <div className="rounded-xl border border-border p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Star className="h-5 w-5 fill-accent-amber text-accent-amber" />
              Customer Reviews
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              Feedback from drivers who have charged at this station.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Star className="h-6 w-6 fill-accent-amber text-accent-amber" />

            <span className="text-2xl font-semibold">
              {Number(station.avg_rating ?? 0).toFixed(1)}
            </span>

            <span className="text-sm text-text-muted">
              / 5
            </span>
          </div>
        </div>

        <p className="mb-4 text-sm text-text-muted">
          {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
        </p>

        <div className="border-t border-border pt-5">
          {reviews.length === 0 ? (
            <div className="py-8 text-center">
              <Star className="mx-auto h-10 w-10 text-text-muted" />

              <p className="mt-3 font-medium text-text-primary">
                No reviews yet
              </p>

              <p className="mt-1 text-sm text-text-muted">
                Driver reviews will appear here after completed charging sessions.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {reviews.map((review) => {
                const reviewerName =
                  review.driver?.full_name?.trim() || "Driver"

                const initials = reviewerName
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0].toUpperCase())
                  .join("")

                return (
                  <div
                    key={review.id}
                    className="border-b border-border pb-5 last:border-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">

                      {/* Reviewer information */}
                      <div className="flex items-center gap-3">
                        {review.driver?.avatar_url ? (
                          <img
                            src={review.driver.avatar_url}
                            alt={reviewerName}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 font-semibold text-accent">
                            {initials || "D"}
                          </div>
                        )}

                        <div>
                          <p className="font-medium text-text-primary">
                            {reviewerName}
                          </p>

                          <p className="text-xs text-text-muted">
                            Verified station review
                          </p>
                        </div>
                      </div>

                      {/* Review date */}
                      <span className="text-xs text-text-muted">
                        {format(
                          new Date(review.created_at),
                          "dd MMM yyyy"
                        )}
                      </span>
                    </div>

                    {/* Star rating */}
                    <div
                      className="mt-3 flex items-center gap-1"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? "fill-accent-amber text-accent-amber"
                              : "text-text-muted"
                          }`}
                        />
                      ))}

                      <span className="ml-1 text-xs text-text-muted">
                        {review.rating}/5
                      </span>
                    </div>

                    {/* Review comment */}
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                      {review.comment?.trim() ||
                        "No written feedback provided."}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Availability */}
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-semibold text-text-primary">
            <Clock className="h-5 w-5" />
            Upcoming availability
          </h2>

          <span className="text-xs text-text-muted">
            {upcomingSlots.length} slots available
          </span>
        </div>

        {displayedSlots.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {displayedSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-xl border border-accent/40 bg-accent/5 p-3"
                >
                  <p className="text-xs text-text-muted">
                    {format(
                      new Date(slot.start_time),
                      "EEE, MMM d"
                    )}
                  </p>

                  <p className="mt-1 font-semibold">
                    {format(
                      new Date(slot.start_time),
                      "h:mm a"
                    )}
                  </p>

                  <p className="mt-1 text-xs text-accent">
                    Available
                  </p>
                </div>
              ))}
            </div>

            {upcomingSlots.length > 6 && (
              <p className="mt-3 text-xs text-text-muted">
                Showing the next 6 available slots. More slots
                can be viewed when booking.
              </p>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-border p-5 text-center">
            <Clock className="mx-auto mb-2 h-6 w-6 text-text-muted" />

            <p className="font-medium">
              No upcoming slots available
            </p>

            <p className="mt-1 text-sm text-text-muted">
              Please check back later for new charging slots.
            </p>
          </div>
        )}
      </div>

      {/* Booking Button */}
      {onBookClick && (
        <Button
          size="lg"
          className="w-full"
          onClick={onBookClick}
          disabled={
            station.status !== "active" ||
            upcomingSlots.length === 0
          }
        >
          {station.status !== "active"
            ? "Station unavailable"
            : upcomingSlots.length === 0
              ? "No slots available"
              : "Book a Charging Slot"}
        </Button>
      )}
    </div>
  )
}
