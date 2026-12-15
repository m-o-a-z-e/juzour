import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { ROLE_HOME, UserRole } from "@/lib/session";

export async function GET() {
  try {
    const [classrooms, adminCount] = await Promise.all([
      prisma.classroom.findMany({ orderBy: { nameAr: "asc" } }),
      prisma.user.count({ where: { role: "ADMIN" } }),
    ]);

    return NextResponse.json({
      classrooms,
      canRegisterAdmin: adminCount === 0,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load signup options" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const nameAr = body.nameAr?.trim();
    const nameEn = body.nameEn?.trim() || nameAr;
    const email = body.email?.trim().toLowerCase();
    const password = body.password?.trim();
    const role = body.role as UserRole;
    const classroomId = body.classroomId?.trim();

    if (!nameAr || !email || !password || !role) {
      return NextResponse.json({ error: "جميع الحقول المطلوبة يجب ملؤها" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" },
        { status: 400 }
      );
    }

    const allowedRoles: UserRole[] = ["STUDENT", "PARENT", "TEACHER", "ADMIN"];
    if (!allowedRoles.includes(role)) {
      return NextResponse.json({ error: "نوع الحساب غير صحيح" }, { status: 400 });
    }

    if (role === "ADMIN") {
      const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
      if (adminCount > 0) {
        return NextResponse.json(
          { error: "يوجد حساب إدارة بالفعل، يرجى تسجيل الدخول به" },
          { status: 403 }
        );
      }
    }

    if (role === "STUDENT" && !classroomId) {
      return NextResponse.json({ error: "يرجى اختيار الفصل الدراسي للطالب" }, { status: 400 });
    }

    const hashedPassword = hashPassword(password);
    const isApproved = role !== "TEACHER";

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          nameAr,
          nameEn,
          email,
          password: hashedPassword,
          role,
          isApproved,
        },
      });

      if (role === "STUDENT" && classroomId) {
        await tx.student.create({
          data: {
            userId: created.id,
            classroomId,
          },
        });
      }

      return created;
    });

    if (!isApproved) {
      return NextResponse.json({
        success: true,
        pendingApproval: true,
        message: "تم تسجيل حسابك كمعلم بنجاح، لكنه موقوف حالياً لحين موافقة الإدارة وتحديد فصولك وموادك.",
      });
    }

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
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "البريد الإلكتروني مسجل بالفعل" }, { status: 409 });
    }
    console.error(error);
    return NextResponse.json({ error: "تعذر إنشاء الحساب" }, { status: 500 });
  }
}