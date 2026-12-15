import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl, safeUserSelect } from "@/lib/security";

async function getTeacherContext() {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized", status: 401 as const };
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return { error: "Forbidden", status: 403 as const };
  }
  if (user.role === "TEACHER" && !user.isApproved) {
    return { error: "حسابك موقوف حالياً لحين موافقة الإدارة", status: 403 as const };
  }

  if (user.role === "ADMIN") {
    return { user, isAdmin: true, assignments: [] };
  }

  const assignments = await prisma.teacherAssignment.findMany({
    where: { teacherId: user.id },
    include: { classroom: true, subject: true },
  });

  return { user, isAdmin: false, assignments };
}

function hasAssignment(
  assignments: { classroomId: string; subjectId: string }[],
  classroomId: string,
  subjectId: string
) {
  return assignments.some((a) => a.classroomId === classroomId && a.subjectId === subjectId);
}

export async function GET() {
  try {
    const ctx = await getTeacherContext();
    if ("error" in ctx) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const today = new Date().toISOString().split("T")[0];

    if (!ctx.isAdmin && ctx.assignments.length === 0) {
      return NextResponse.json({
        isAdmin: false,
        assignments: [],
        students: [],
        subjects: [],
        classrooms: [],
        liveSessions: [],
        homeworks: [],
        lessons: [],
        today,
      });
    }

    const classroomIds = [...new Set(ctx.assignments.map((a) => a.classroomId))];
    const subjectIds = [...new Set(ctx.assignments.map((a) => a.subjectId))];
    const pairFilter = ctx.assignments.map((a) => ({
      classroomId: a.classroomId,
      subjectId: a.subjectId,
    }));

    const [students, subjects, classrooms, liveSessions, homeworks, lessons] = await Promise.all([
      prisma.student.findMany({
        where: ctx.isAdmin ? undefined : { classroomId: { in: classroomIds } },
        include: {
          user: { select: safeUserSelect },
          classroom: true,
          attendances: { where: { date: today } },
          engagements: { where: { date: today } },
        },
      }),
      prisma.subject.findMany({
        where: ctx.isAdmin ? undefined : { id: { in: subjectIds } },
      }),
      prisma.classroom.findMany({
        where: ctx.isAdmin ? undefined : { id: { in: classroomIds } },
      }),
      prisma.liveSession.findMany({
        where: ctx.isAdmin ? undefined : { OR: pairFilter },
        include: {
          subject: true,
          classroom: true,
          participants: {
            include: {
              student: { include: { user: { select: safeUserSelect } } },
            },
          },
        },
        orderBy: { id: "desc" },
      }),
      prisma.homework.findMany({
        where: ctx.isAdmin ? undefined : { OR: pairFilter },
        include: {
          subject: true,
          classroom: true,
          submissions: {
            include: {
              student: { include: { user: { select: safeUserSelect } } },
            },
          },
        },
        orderBy: { id: "desc" },
      }),
      prisma.lesson.findMany({
        where: ctx.isAdmin ? undefined : { OR: pairFilter },
        include: {
          subject: true,
          classroom: true,
        },
        orderBy: [{ date: "desc" }, { id: "desc" }],
        take: 30,
      }),
    ]);

    return NextResponse.json({
      isAdmin: ctx.isAdmin,
      assignments: ctx.assignments,
      students,
      subjects,
      classrooms,
      liveSessions,
      homeworks,
      lessons,
      today,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getTeacherContext();
    if ("error" in ctx) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const body = await req.json();
    const { type } = body;
    const today = new Date().toISOString().split("T")[0];

    if (type === "CREATE_LESSON") {
      const { classroomId, subjectId, titleAr, titleEn, date } = body;
      if (!classroomId || !subjectId || !titleAr?.trim()) {
        return NextResponse.json({ error: "يرجى إدخال عنوان الدرس والفصل والمادة" }, { status: 400 });
      }

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, classroomId, subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية لهذا الفصل والمادة" }, { status: 403 });
      }

      const lesson = await prisma.lesson.create({
        data: {
          classroomId,
          subjectId,
          titleAr: titleAr.trim(),
          titleEn: titleEn?.trim() || titleAr.trim(),
          date: date || today,
        },
        include: { subject: true, classroom: true },
      });

      return NextResponse.json({ success: true, lesson });
    }

    if (type === "DELETE_LESSON") {
      const { lessonId } = body;
      if (!lessonId) {
        return NextResponse.json({ error: "Missing lesson id" }, { status: 400 });
      }

      const existing = await prisma.lesson.findUnique({ where: { id: lessonId } });
      if (!existing) {
        return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
      }

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, existing.classroomId, existing.subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية لحذف هذا الدرس" }, { status: 403 });
      }

      await prisma.lesson.delete({ where: { id: lessonId } });
      return NextResponse.json({ success: true });
    }

    if (type === "GRADE_SUBMISSION") {
      const { homeworkId, studentId, score, teacherFeedback } = body;

      const hw = await prisma.homework.findUnique({ where: { id: homeworkId } });
      if (!hw) return NextResponse.json({ error: "Homework not found" }, { status: 404 });

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, hw.classroomId, hw.subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية لتصحيح هذا الواجب" }, { status: 403 });
      }

      const submission = await prisma.homeworkSubmission.upsert({
        where: { homeworkId_studentId: { homeworkId, studentId } },
        update: {
          score: Number(score),
          teacherFeedback: teacherFeedback?.trim() || null,
          status: "GRADED",
        },
        create: {
          homeworkId,
          studentId,
          score: Number(score),
          teacherFeedback: teacherFeedback?.trim() || null,
          status: "GRADED",
          submittedAt: new Date(),
        },
      });

      return NextResponse.json({ success: true, submission });
    }

    if (type === "BULK_DAILY") {
      const { subjectId, records } = body;

      let allowedRecords = Array.isArray(records) ? records : [];
      if (!ctx.isAdmin) {
        const allowedClassesForSubject = new Set(
          ctx.assignments.filter((a) => a.subjectId === subjectId).map((a) => a.classroomId)
        );
        const studentsList = await prisma.student.findMany({
          where: { id: { in: allowedRecords.map((r: any) => r.studentId) } },
          select: { id: true, classroomId: true },
        });
        const allowedStudentIds = new Set(
          studentsList
            .filter((s) => allowedClassesForSubject.has(s.classroomId))
            .map((s) => s.id)
        );
        allowedRecords = allowedRecords.filter((r: any) => allowedStudentIds.has(r.studentId));
      }

      if (allowedRecords.length === 0) {
        return NextResponse.json({ error: "ليست لديك صلاحية على هؤلاء الطلاب لهذه المادة" }, { status: 403 });
      }

      await prisma.$transaction(
        allowedRecords.flatMap((rec: any) => [
          prisma.attendance.upsert({
            where: {
              studentId_subjectId_date: {
                studentId: rec.studentId,
                subjectId,
                date: today,
              },
            },
            update: { status: rec.status },
            create: {
              studentId: rec.studentId,
              subjectId,
              date: today,
              status: rec.status,
            },
          }),
          prisma.engagement.upsert({
            where: {
              studentId_date: {
                studentId: rec.studentId,
                date: today,
              },
            },
            update: {
              participation: Number(rec.participation),
              attention: Number(rec.attention),
              taskCompletion: Number(rec.taskCompletion),
            },
            create: {
              studentId: rec.studentId,
              date: today,
              participation: Number(rec.participation),
              attention: Number(rec.attention),
              taskCompletion: Number(rec.taskCompletion),
            },
          }),
        ])
      );

      return NextResponse.json({ success: true });
    }

    if (type === "HOMEWORK") {
      const {
        classroomId,
        subjectId,
        titleAr,
        descriptionAr,
        attachmentUrl,
        attachmentName,
        links,
        questions,
        allowFileUpload,
        dueDate,
        maxScore,
      } = body;

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, classroomId, subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية لهذا الفصل والمادة" }, { status: 403 });
      }

      if (attachmentUrl && !isSafeUrl(attachmentUrl, true)) {
        return NextResponse.json({ error: "رابط المرفق غير صالح" }, { status: 400 });
      }

      const safeLinks = Array.isArray(links)
        ? links
            .filter((l: any) => isSafeUrl(l?.url))
            .map((l: any) => ({
              label: String(l.label || "").trim(),
              url: String(l.url).trim(),
            }))
        : [];

      const safeQuestions = Array.isArray(questions)
        ? questions.map((q: any) => ({
            ...q,
            linkUrl: q?.linkUrl && isSafeUrl(q.linkUrl) ? String(q.linkUrl).trim() : "",
          }))
        : [];

      const hw = await prisma.homework.create({
        data: {
          classroomId,
          subjectId,
          titleAr,
          titleEn: titleAr,
          descriptionAr: descriptionAr || null,
          descriptionEn: descriptionAr || null,
          attachmentUrl: attachmentUrl || null,
          attachmentName: attachmentName || null,
          linksJson: safeLinks.length > 0 ? JSON.stringify(safeLinks) : null,
          questionsJson: safeQuestions.length > 0 ? JSON.stringify(safeQuestions) : null,
          allowFileUpload: allowFileUpload ?? true,
          dueDate,
          maxScore: Number(maxScore) || 10,
        },
      });
      return NextResponse.json({ success: true, homework: hw });
    }

    if (type === "MATERIAL") {
      const { classroomId, subjectId, titleAr, materialType, url } = body;

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, classroomId, subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية لهذا الفصل والمادة" }, { status: 403 });
      }

      if (!isSafeUrl(url, true)) {
        return NextResponse.json({ error: "رابط الماتريال غير صالح" }, { status: 400 });
      }

      const mat = await prisma.material.create({
        data: {
          classroomId,
          subjectId,
          titleAr,
          titleEn: titleAr,
          type: materialType,
          url: url.trim(),
        },
      });
      return NextResponse.json({ success: true, material: mat });
    }

    if (type === "CREATE_LIVE") {
      const { classroomId, subjectId, titleAr, scheduledAt, roomName } = body;

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, classroomId, subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية لهذا الفصل والمادة" }, { status: 403 });
      }

      if (roomName && !isSafeUrl(roomName)) {
        return NextResponse.json({ error: "رابط الاجتماع غير صالح" }, { status: 400 });
      }

      const session = await prisma.liveSession.create({
        data: {
          classroomId,
          subjectId,
          titleAr,
          titleEn: titleAr,
          scheduledAt,
          roomName: roomName?.trim() || "https://meet.google.com/",
          status: "SCHEDULED",
        },
      });
      return NextResponse.json({ success: true, session });
    }

    if (type === "TOGGLE_LIVE") {
      const { sessionId, status } = body;
      const existing = await prisma.liveSession.findUnique({ where: { id: sessionId } });
      if (!existing) return NextResponse.json({ error: "Session not found" }, { status: 404 });

      if (!ctx.isAdmin && !hasAssignment(ctx.assignments, existing.classroomId, existing.subjectId)) {
        return NextResponse.json({ error: "ليست لديك صلاحية على هذه الحصة" }, { status: 403 });
      }

      const session = await prisma.liveSession.update({
        where: { id: sessionId },
        data: { status },
      });
      return NextResponse.json({ success: true, session });
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}