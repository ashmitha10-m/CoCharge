
import { NextResponse } from "next/server"
import crypto from "crypto"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingId,
    } = await request.json()

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !bookingId
    ) {
      return NextResponse.json(
        { error: "Missing payment verification details" },
        { status: 400 },
      )
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET

    if (!keySecret) {
      console.error("Razorpay secret is missing")
      return NextResponse.json(
        { error: "Payment service is not configured" },
        { status: 500 },
      )
    }

    // Verify the signed-in user.
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to verify payment" },
        { status: 401 },
      )
    }

    // Verify Razorpay payment signature.
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex")

    const signaturesMatch =
      expectedSignature.length === razorpay_signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expectedSignature, "hex"),
        Buffer.from(razorpay_signature, "hex"),
      )

    if (!signaturesMatch) {
      return NextResponse.json(
        { error: "Payment signature verification failed" },
        { status: 400 },
      )
    }

    // Use the service-role client for the confirmation RPC.
    const admin = createAdminClient()

    // Confirm only the booking belonging to this signed-in user
    // and matching the Razorpay order.
    const { data: booking, error: bookingError } = await admin
      .from("bookings")
      .select("id, driver_id, status, razorpay_order_id")
      .eq("id", bookingId)
      .maybeSingle()

    if (bookingError || !booking) {
      console.error("Booking lookup error:", bookingError)

      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 },
      )
    }

    if (booking.driver_id !== user.id) {
      return NextResponse.json(
        { error: "You are not authorized to confirm this booking" },
        { status: 403 },
      )
    }

    if (booking.razorpay_order_id !== razorpay_order_id) {
      return NextResponse.json(
        { error: "Payment order does not match this booking" },
        { status: 400 },
      )
    }

    if (booking.status === "confirmed") {
      return NextResponse.json({
        success: true,
        message: "Booking is already confirmed",
        bookingId,
      })
    }

    // Confirm the paid booking in the database.
    const { data, error: confirmError } = await admin.rpc(
      "confirm_paid_booking",
      {
        p_booking_id: bookingId,
        p_order_id: razorpay_order_id,
        p_payment_id: razorpay_payment_id,
      },
    )

    if (confirmError) {
      console.error("Booking confirmation RPC error:", confirmError)

      return NextResponse.json(
        { error: confirmError.message || "Could not confirm booking" },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified and booking confirmed",
      bookingId,
      data,
    })
  } catch (error) {
    console.error("Razorpay verify-payment error:", error)

    return NextResponse.json(
      { error: "Payment verification failed. Please contact support." },
      { status: 500 },
    )
  }
}
