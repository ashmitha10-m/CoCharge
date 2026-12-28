
"use client"

import { useState } from "react"
import Link from "next/link"
import type { Station, Slot,Profile, Review } from "@/types"
import { StationDetail } from "@/components/station/StationDetail"
import { BookingModal } from "@/components/station/BookingModal"
import { Button } from "@/components/ui/Button"

interface ReviewWithDriver extends Review {
  driver?: Pick<Profile, "id" | "full_name" | "avatar_url">
}

interface StationDetailClientProps {
  station: Station
  slots: Slot[]
  reviews: ReviewWithDriver[]
}

export function StationDetailClient({
  station,
  slots,
  reviews,
}: StationDetailClientProps) {
  const [bookingOpen, setBookingOpen] = useState(false)

  const [batteryCapacity, setBatteryCapacity] = useState("60")
  const [currentBattery, setCurrentBattery] = useState("20")
  const [targetBattery, setTargetBattery] = useState("80")

  const capacity = Number(batteryCapacity)
  const current = Number(currentBattery)
  const target = Number(targetBattery)

  const validInputs =
    batteryCapacity.trim() !== "" &&
    currentBattery.trim() !== "" &&
    targetBattery.trim() !== "" &&
    Number.isFinite(capacity) &&
    Number.isFinite(current) &&
    Number.isFinite(target) &&
    capacity > 0 &&
    current >= 0 &&
    target <= 100 &&
    current <= 100 &&
    target > current &&
    station.power_kw > 0 &&
    station.price_per_kwh >= 0

  const energyRequired = validInputs
    ? (capacity * (target - current)) / 100
    : 0

  // Approximate 90% charging efficiency for cost estimation.
  const estimatedCost = validInputs
    ? (energyRequired / 0.9) * station.price_per_kwh
    : 0

  // Ideal charging time based on the station's rated power.
  const chargingHours = validInputs
    ? energyRequired / station.power_kw
    : 0

  const chargingMinutes = Math.round(chargingHours * 60)
  const hours = Math.floor(chargingMinutes / 60)
  const minutes = chargingMinutes % 60

  return (
    <>
      <div className="mb-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">← Back to map</Link>
        </Button>
      </div>

      <StationDetail
  station={station}
  slots={slots}
  reviews={reviews}
  onBookClick={() => setBookingOpen(true)}
/>

      {/* Charging Cost Calculator */}
      <section className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl font-semibold">
            Charging Cost & Time Calculator
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Estimate how much it will cost and how long charging may take
            at this station.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Battery capacity (kWh)
            </label>
            <input
              type="number"
              min="1"
              step="0.1"
              value={batteryCapacity}
              onChange={(e) => setBatteryCapacity(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. 60"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Current battery (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={currentBattery}
              onChange={(e) => setCurrentBattery(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. 20"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Target battery (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={targetBattery}
              onChange={(e) => setTargetBattery(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. 80"
            />
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">
            Station charging power:{" "}
            <strong className="text-foreground">
              {station.power_kw} kW
            </strong>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Station price:{" "}
            <strong className="text-foreground">
              ₹{station.price_per_kwh}/kWh
            </strong>
          </p>
        </div>

        {!validInputs ? (
          <p className="mt-4 text-sm text-destructive">
            Enter valid values. Target battery must be higher than current
            battery, and capacity must be greater than zero.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Energy required
              </p>
              <p className="mt-2 text-2xl font-bold">
                {energyRequired.toFixed(2)} kWh
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Estimated charging time
              </p>
              <p className="mt-2 text-2xl font-bold">
                {hours}h {minutes}m
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Estimated charging cost
              </p>
              <p className="mt-2 text-2xl font-bold text-primary">
                ₹{estimatedCost.toFixed(2)}
              </p>
            </div>
          </div>
        )}

        <p className="mt-4 text-xs text-muted-foreground">
          Estimates only. Cost assumes approximately 90% charging
          efficiency. Actual charging time may vary due to vehicle
          charging limits, battery temperature and charging speed.
        </p>
      </section>

      <BookingModal
        station={station}
        slots={slots}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
      />
    </>
  )
}
