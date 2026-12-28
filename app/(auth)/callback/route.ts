
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

const allowedRoles = ["driver", "host", "both"] as const

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)

  const code = searchParams.get("code")
  const requestedRole = searchParams.get("role")
  const requestedNext = searchParams.get("next") ?? "/"

  // Only allow internal redirect paths.
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/"

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin)
    )
  }

  const supabase = await createClient()

  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code)

  if (exchangeError) {
    console.error("OAuth callback error:", exchangeError.message)

    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin)
    )
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin)
    )
  }

  // Apply the selected role only to a newly created Google account.
  const isGoogleUser = user.app_metadata?.provider === "google"

  const isValidRole = allowedRoles.some(
    (role) => role === requestedRole
  )

  const accountCreatedRecently =
    Date.now() - new Date(user.created_at).getTime() < 5 * 60 * 1000

  if (isGoogleUser && isValidRole && accountCreatedRecently) {
    const { error: roleError } = await supabase
      .from("profiles")
      .update({ role: requestedRole })
      .eq("id", user.id)

    if (roleError) {
      console.error("Profile role update failed:", roleError.message)

      return NextResponse.redirect(
        new URL("/login?error=role_setup_failed", origin)
      )
    }
  }

  return NextResponse.redirect(new URL(next, origin))
}
