
"use client"

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import type { StationWithDetails, Slot } from "@/types"

const DEFAULT_CENTER = {
  lat: 12.9716,
  lng: 77.5946,
}

interface UseNearbyStationsOptions {
  latitude?: number | null
  longitude?: number | null
  connectorFilter?: string[] | null
  enabled?: boolean
}

// Calculate accurate distance between two coordinates.
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const earthRadius = 6371

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180

  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return earthRadius * c
}

export function useNearbyStations(
  options: UseNearbyStationsOptions = {}
) {
  const {
    connectorFilter,
    enabled = true,
  } = options

  const [userLocation, setUserLocation] = useState<{
    lat: number
    lng: number
  } | null>(null)

  useEffect(() => {
    if (!navigator.geolocation) {
      setUserLocation(DEFAULT_CENTER)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
      },
      () => setUserLocation(DEFAULT_CENTER),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    )
  }, [])

  const lat =
    options.latitude ?? userLocation?.lat ?? DEFAULT_CENTER.lat

  const lng =
    options.longitude ?? userLocation?.lng ?? DEFAULT_CENTER.lng

  const supabase = createClient()

  return useQuery({
    queryKey: [
      "nearby-stations",
      lat,
      lng,
      connectorFilter,
    ],

    queryFn: async (): Promise<StationWithDetails[]> => {
      const { data, error } = await supabase
        .from("stations")
        .select("*")
        .eq("status", "active")

      if (error) throw error
      if (!data) return []

      let stations = data as StationWithDetails[]

      // Apply connector filtering.
      if (connectorFilter && connectorFilter.length > 0) {
        stations = stations.filter((station) =>
          station.connector_types?.some((connector) =>
            connectorFilter.includes(connector)
          )
        )
      }

      // Fetch future available slots.
      const stationIds = stations.map((station) => station.id)

      let slots: Slot[] = []

      if (stationIds.length > 0) {
        const { data: slotData, error: slotError } =
          await supabase
            .from("slots")
            .select("*")
            .in("station_id", stationIds)
            .eq("status", "available")
            .gt("start_time", new Date().toISOString())
            .order("start_time", { ascending: true })

        if (slotError) throw slotError

        slots = (slotData ?? []) as Slot[]
      }

      // Attach slots to their respective stations.
      stations = stations.map((station) => ({
        ...station,
        slots: slots.filter(
          (slot) => slot.station_id === station.id
        ),
      }))

      // Sort by accurate geographical distance.
      stations.sort((a, b) => {
        const distanceA = calculateDistance(
          lat,
          lng,
          a.latitude,
          a.longitude
        )

        const distanceB = calculateDistance(
          lat,
          lng,
          b.latitude,
          b.longitude
        )

        return distanceA - distanceB
      })

      return stations
    },

    enabled,
  })
}
