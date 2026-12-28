
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { StationDetailClient } from "./StationDetailClient"
import type { Profile, Review } from "@/types"

interface ReviewWithDriver extends Review {
  driver?: Pick<Profile, "id" | "full_name" | "avatar_url">
}

export default async function StationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch station details
  const { data: station, error } = await supabase
    .from("stations")
    .select("*")
    .eq("id", id)
    .single()

  if (error || !station) notFound()

  // Fetch upcoming available slots
  const now = new Date().toISOString()

  const { data: slots, error: slotsError } = await supabase
    .from("slots")
    .select("*")
    .eq("station_id", id)
    .eq("status", "available")
    .gte("start_time", now)
    .order("start_time", { ascending: true })

  if (slotsError) {
    console.error("Error fetching charging slots:", slotsError)
  }

  // Fetch station reviews
  const { data: reviewData, error: reviewsError } = await supabase
    .from("reviews")
    .select("id, booking_id, driver_id, station_id, rating, comment, created_at")
    .eq("station_id", id)
    .order("created_at", { ascending: false })

  if (reviewsError) {
    console.error("Error fetching station reviews:", reviewsError)
  }

  const reviews = (reviewData ?? []) as Review[]

  // Fetch reviewer profiles
  const driverIds = [...new Set(reviews.map((review) => review.driver_id))]

  let profiles: Pick<Profile, "id" | "full_name" | "avatar_url">[] = []

  if (driverIds.length > 0) {
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", driverIds)

    if (profileError) {
      console.error("Error fetching reviewer profiles:", profileError)
    } else {
      profiles = profileData ?? []
    }
  }

  // Attach reviewer information to each review
  const reviewsWithDrivers: ReviewWithDriver[] = reviews.map((review) => ({
    ...review,
    driver: profiles.find((profile) => profile.id === review.driver_id),
  }))

  return (
    <div className="min-h-screen p-6">
      <StationDetailClient
        station={station}
        slots={slots ?? []}
        reviews={reviewsWithDrivers}
      />
    </div>
  )
}
