import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  IDLE_REASON,
  IDLE_TIMEOUT_MS,
  LAST_ACTIVITY_COOKIE,
  isIdleExpired,
  lastActiveAt,
} from "@/lib/auth/idle";

export type Role = "rep" | "kkal" | "amiel" | "admin";

// Which top-level route prefix each role is allowed into.
const ROLE_HOME: Record<Role, string> = {
  rep: "/rep",
  kkal: "/kkal",
  amiel: "/amiel",
  admin: "/admin",
};

const PUBLIC_PATHS = ["/login", "/register", "/auth"];

function isPublicPath(pathname: string) {
  return (
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/")) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/api/public")
  );
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user ?? null;
  const pathname = request.nextUrl.pathname;

  // Idle timeout (see lib/auth/idle.ts): too long since the last request
  // -> sign out and back to the login page with an explanation.
  if (user) {
    const lastActive = lastActiveAt(
      request.cookies.get(LAST_ACTIVITY_COOKIE)?.value,
      user.last_sign_in_at
    );
    if (isIdleExpired(lastActive)) {
      await supabase.auth.signOut({ scope: "local" });
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("reason", IDLE_REASON);
      const redirect = NextResponse.redirect(url);
      // Carry over the cleared auth cookies set by signOut().
      supabaseResponse.cookies
        .getAll()
        .forEach((c) => redirect.cookies.set(c));
      redirect.cookies.delete(LAST_ACTIVITY_COOKIE);
      return redirect;
    }
  }

  const response = await routeRequest(
    request,
    supabase,
    user,
    pathname,
    supabaseResponse
  );
  if (user) {
    response.cookies.set(LAST_ACTIVITY_COOKIE, String(Date.now()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.ceil((IDLE_TIMEOUT_MS * 2) / 1000),
    });
  }
  return response;
}

// Role-based routing for the current request. Returns either a redirect or
// the pass-through response carrying Supabase's refreshed auth cookies.
async function routeRequest(
  request: NextRequest,
  supabase: ReturnType<typeof createServerClient>,
  user: { id: string } | null,
  pathname: string,
  supabaseResponse: NextResponse
): Promise<NextResponse> {
  // Not logged in and hitting a protected route -> send to /login
  if (!user && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Logged in: figure out the role and enforce that each role only
  // reaches its own section of the app.
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = (profile?.role as Role | undefined) ?? "rep";
    const home = ROLE_HOME[role];

    const onLoginOrRegister =
      pathname === "/login" || pathname.startsWith("/register");

    if (onLoginOrRegister || pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = home;
      return NextResponse.redirect(url);
    }

    // Admin gets everything kkal and amiel staff can do, on top of its own
    // /admin section -- it's the one role allowed to cross into another
    // role's route prefix. (Not /rep: that flow is tied to the visitor's
    // own `reps` row, which an admin user doesn't have.)
    if (role === "admin") {
      if (pathname.startsWith("/rep")) {
        const url = request.nextUrl.clone();
        url.pathname = home;
        return NextResponse.redirect(url);
      }
      return supabaseResponse;
    }

    const otherRoleRoots = Object.values(ROLE_HOME).filter((r) => r !== home);
    if (otherRoleRoots.some((root) => pathname.startsWith(root))) {
      const url = request.nextUrl.clone();
      url.pathname = home;
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
