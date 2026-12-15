import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { ROLE_HOME, UserRole } from "@/lib/session";
import { checkLoginRateLimit, resetLoginRateLimit } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = body.email?.trim().toLowerCase();
    const password = body.password?.trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rateKey = `${ip}:${email}`;
    const limit = checkLoginRateLimit(rateKey);

    if (!limit.allowed) {
      return NextResponse.json(
        { error: "محاولات تسجيل دخول كثيرة. حاول مرة أخرى بعد 15 دقيقة." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !verifyPassword(password, user.password)) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    if (user.role === "TEACHER" && !user.isApproved) {
      return NextResponse.json(
        { error: "حسابك موقوف حالياً وفي انتظار موافقة الإدارة." },
        { status: 403 }
      );
    }

    if (!user.password.startsWith("scrypt:")) {
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashPassword(password) },
      });
    }

    resetLoginRateLimit(rateKey);

    const role = user.role as UserRole;

    await setSessionCookie({
      userId: user.id,
      role,
      email: user.email,
      nameAr: user.nameAr,
      nameEn: user.nameEn,
    });

    return NextResponse.json({
      success: true,
      redirectTo: ROLE_HOME[role] || "/",
      user: {
        id: user.id,
        nameAr: user.nameAr,
        nameEn: user.nameEn,
        email: user.email,
        role,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "تعذر تسجيل الدخول" }, { status: 500 });
  }
}