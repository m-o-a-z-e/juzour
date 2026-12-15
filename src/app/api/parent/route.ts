import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { safeUserSelect } from "@/lib/security";

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (currentUser.role !== "PARENT" && currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const parentSelect = {
      id: true,
      nameAr: true,
      nameEn: true,
      parentLinks: {
        include: {
          student: {
            include: {
              user: { select: safeUserSelect },
              classroom: {
                include: {
                  lessons: { include: { subject: true }, orderBy: { date: "desc" as const } },
                  homeworks: { include: { subject: true }, orderBy: { id: "desc" as const } },
                },
              },
              attendances: { include: { subject: true }, orderBy: { date: "desc" as const } },
              engagements: { orderBy: { date: "desc" as const }, take: 1 },
              submissions: true,
            },
          },
        },
      },
    };

    const parent =
      currentUser.role === "PARENT"
        ? await prisma.user.findUnique({ where: { id: currentUser.id }, select: parentSelect })
        : await prisma.user.findFirst({ where: { role: "PARENT" }, select: parentSelect });

    if (!parent) {
      return NextResponse.json({ error: "No parent found" }, { status: 404 });
    }

    const children = parent.parentLinks.map(({ student }) => {
      const latestEngagement = student.engagements[0] || {
        participation: 0,
        attention: 0,
        taskCompletion: 0,
      };

      const homeworks = student.classroom.homeworks.map((hw) => {
        const sub = student.submissions.find((s) => s.homeworkId === hw.id);
        return {
          id: hw.id,
          subjectAr: hw.subject.nameAr,
          subjectEn: hw.subject.nameEn,
          titleAr: hw.titleAr,
          titleEn: hw.titleEn,
          dueDate: hw.dueDate,
          status: sub?.status || "NOT_SUBMITTED",
          score: sub?.score != null ? `${sub.score.toFixed(2)} / ${hw.maxScore.toFixed(2)}` : undefined,
        };
      });

      const flags: string[] = [];
      student.attendances.forEach((att) => {
        if (att.status === "LATE") flags.push(`تأخير في ${att.subject.nameAr} / Late to ${att.subject.nameEn}`);
        if (att.status === "ABSENT") flags.push(`غياب عن ${att.subject.nameAr} / Absent from ${att.subject.nameEn}`);
      });

      const notSubmittedCount = homeworks.filter((h) => h.status === "NOT_SUBMITTED").length;
      if (notSubmittedCount > 0) {
        flags.push(`${notSubmittedCount} واجبات لم تُسلّم بعد / ${notSubmittedCount} homework not submitted`);
      }

      return {
        id: student.id,
        classroomId: student.classroomId,
        nameAr: student.user.nameAr,
        nameEn: student.user.nameEn,
        gradeAr: student.classroom.nameAr,
        gradeEn: student.classroom.nameEn,
        dayStatusAr: flags.length === 0 ? "يوم ممتاز" : "يحتاج متابعة",
        dayStatusEn: flags.length === 0 ? "Good day" : "Needs attention",
        lessons: student.classroom.lessons.map((l) => ({
          subjectAr: l.subject.nameAr,
          subjectEn: l.subject.nameEn,
          titleAr: l.titleAr,
          titleEn: l.titleEn,
        })),
        attendance: student.attendances.map((a) => ({
          subjectAr: a.subject.nameAr,
          subjectEn: a.subject.nameEn,
          status: a.status,
        })),
        engagement: latestEngagement,
        homeworks,
        flags,
      };
    });

    return NextResponse.json({
      parent: { id: parent.id, nameAr: parent.nameAr, nameEn: parent.nameEn },
      children,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load parent data" }, { status: 500 });
  }
}