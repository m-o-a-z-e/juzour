import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ROLE_HOME, SESSION_COOKIE_NAME, UserRole, verifySession } from "@/lib/session";

const ROUTE_ROLES: { prefix: string; roles: UserRole[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/teacher", roles: ["TEACHER", "ADMIN"] },
  { prefix: "/student", roles: ["STUDENT", "ADMIN"] },
  { prefix: "/parent", roles: ["PARENT", "ADMIN"] },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySession(token);

  if (pathname === "/login" || pathname === "/signup") {
    if (session) {
      const home = ROLE_HOME[session.role] || "/";
      return NextResponse.redirect(new URL(home, request.url));
    }
    return NextResponse.next();
  }

  const matchedRule = ROUTE_ROLES.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
  );

  if (matchedRule) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (!matchedRule.roles.includes(session.role)) {
      const home = ROLE_HOME[session.role] || "/";
      return NextResponse.redirect(new URL(home, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/teacher/:path*",
    "/student/:path*",
    "/parent/:path*",
    "/login",
    "/signup",
  ],
};