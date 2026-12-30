
import { NextResponse } from "next/server"
import Razorpay from "razorpay"
import { createClient } from "@/lib/supabase/server"
import { checkVehicleCompatibility } from "@/lib/vehicle-compatibility"

export async function POST(request: Request) {
  try {
    const {
      slotId,
      vehicleId,
      confirmUnknownCompatibility,
    } = await request.json()

    if (!slotId || !vehicleId) {
      return NextResponse.json(
        { error: "Missing slot ID or vehicle ID" },
        { status: 400 },
      )
    }

    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET

    if (!keyId || !keySecret) {
      console.error("Razorpay environment variables are missing")

      return NextResponse.json(
        { error: "Payment service is not configured" },
        { status: 500 },
      )
    }

    const supabase = await createClient()

    // Confirm the user is signed in.
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to continue" },
        { status: 401 },
      )
    }

    // Fetch the selected vehicle and verify ownership.
    const { data: vehicle, error: vehicleError } = await supabase
      .from("vehicles")
      .select("id, connector_types, vehicle_type")
      .eq("id", vehicleId)
      .eq("user_id", user.id)
      .maybeSingle()

    if (vehicleError || !vehicle) {
      return NextResponse.json(
        { error: "Selected vehicle was not found in your account" },
        { status: 404 },
      )
    }

    // Find the station associated with the selected slot.
    const { data: slot, error: slotError } = await supabase
      .from("slots")
      .select("id, station_id")
      .eq("id", slotId)
      .maybeSingle()

    if (slotError || !slot) {
      return NextResponse.json(
        { error: "Selected charging slot was not found" },
        { status: 404 },
      )
    }

    // Fetch station details, including availability status.
    const { data: station, error: stationError } = await supabase
      .from("stations")
      .select("id, connector_types, status")
      .eq("id", slot.station_id)
      .maybeSingle()

    if (stationError || !station) {
      return NextResponse.json(
        { error: "Charging station was not found" },
        { status: 404 },
      )
    }

    // Block bookings for inactive stations.
    if (station.status !== "active") {
      return NextResponse.json(
        {
          error: "This station is currently unavailable. Please choose another station.",
          code: "STATION_INACTIVE",
        },
        { status: 403 },
      )
    }

    // Verify vehicle and station compatibility on the server.
    const compatibility = checkVehicleCompatibility(
      {
        connector_types: vehicle.connector_types ?? [],
        vehicle_type: vehicle.vehicle_type,
      },
      {
        connector_types: station.connector_types ?? [],
      },
    )

    if (compatibility.status === "incompatible") {
      return NextResponse.json(
        {
          error: "This vehicle is not compatible with the selected station.",
          reason: compatibility.reason,
        },
        { status: 400 },
      )
    }

    if (
      compatibility.status === "unknown" &&
      confirmUnknownCompatibility !== true
    ) {
      return NextResponse.json(
        {
          error: "Please acknowledge the compatibility warning before continuing.",
          reason: compatibility.reason,
        },
        { status: 400 },
      )
    }

    // Atomically reserve the slot and create a pending booking.
    const { data: reservations, error: reservationError } =
      await supabase.rpc("create_booking_reservation", {
        p_slot_id: slotId,
        p_vehicle_id: vehicleId,
      })

    if (reservationError || !reservations?.length) {
      console.error("Slot reservation error:", reservationError)

      return NextResponse.json(
        {
          error:
            reservationError?.message ||
            "This charging slot is no longer available",
        },
        { status: 409 },
      )
    }

    const reservation = reservations[0]

    // Create Razorpay order using the reserved booking amount.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    })

    const order = await razorpay.orders.create({
      amount: Number(reservation.amount_paise),
      currency: "INR",
      receipt: `co_${Date.now()}`,
      notes: {
        booking_id: reservation.booking_id,
        slot_id: slotId,
        driver_id: user.id,
        vehicle_id: vehicle.id,
      },
    })

    // Attach Razorpay order ID to the pending booking.
    const { error: attachError } = await supabase.rpc(
      "attach_razorpay_order",
      {
        p_booking_id: reservation.booking_id,
        p_order_id: order.id,
      },
    )

    if (attachError) {
      console.error("Razorpay order attachment error:", attachError)

      return NextResponse.json(
        { error: "Could not link payment to your booking" },
        { status: 500 },
      )
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      bookingId: reservation.booking_id,
      keyId,
      reservedUntil: reservation.reserved_until,
    })
  } catch (error: unknown) {
  console.error("Razorpay create-order error:", error);

  if (error instanceof Error) {
    console.error("Error message:", error.message);
  }

  return NextResponse.json(
    {
      error: "Failed to create payment order. Check server logs.",
    },
    { status: 500 },
  );
}
}
