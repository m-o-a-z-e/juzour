import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl, safeUserSelect } from "@/lib/security";

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (currentUser.role !== "STUDENT" && currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const student =
      currentUser.role === "STUDENT"
        ? await prisma.student.findUnique({
            where: { userId: currentUser.id },
            include: { user: { select: safeUserSelect }, classroom: true },
          })
        : await prisma.student.findFirst({
            include: { user: { select: safeUserSelect }, classroom: true },
          });

    if (!student) {
      return NextResponse.json({ error: "No student found" }, { status: 404 });
    }

    const [rawHomeworks, materials, liveSessions] = await Promise.all([
      prisma.homework.findMany({
        where: { classroomId: student.classroomId },
        include: {
          subject: true,
          submissions: { where: { studentId: student.id } },
        },
        orderBy: { id: "desc" },
      }),
      prisma.material.findMany({
        where: { classroomId: student.classroomId },
        include: { subject: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.liveSession.findMany({
        where: { classroomId: student.classroomId },
        include: {
          subject: true,
          participants: { where: { studentId: student.id } },
        },
        orderBy: { id: "desc" },
      }),
    ]);

    const homeworks = rawHomeworks.map((hw) => {
      const sub = hw.submissions[0];
      const hasSubmitted = sub && sub.status !== "NOT_SUBMITTED";

      if (!hasSubmitted && hw.questionsJson) {
        const parsed = JSON.parse(hw.questionsJson);
        const sanitized = parsed.map(({ correctIndex, ...rest }: any) => rest);
        return { ...hw, questionsJson: JSON.stringify(sanitized) };
      }

      return hw;
    });

    return NextResponse.json({ student, homeworks, materials, liveSessions });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load student data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (currentUser.role !== "STUDENT" && currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { type } = body;

    const student =
      currentUser.role === "STUDENT"
        ? await prisma.student.findUnique({ where: { userId: currentUser.id } })
        : await prisma.student.findUnique({ where: { id: body.studentId || "" } });

    if (!student) {
      return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
    }

    if (type === "READY_LIVE") {
      const { sessionId } = body;
      const session = await prisma.liveSession.findUnique({ where: { id: sessionId } });
      if (!session || session.classroomId !== student.classroomId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await prisma.liveSessionParticipant.upsert({
        where: { sessionId_studentId: { sessionId, studentId: student.id } },
        update: { isReady: true },
        create: { sessionId, studentId: student.id, isReady: true },
      });
      return NextResponse.json({ success: true });
    }

    if (type === "SUBMIT_HOMEWORK") {
      const { homeworkId, answers, fileUrl } = body;

      if (fileUrl && !isSafeUrl(fileUrl, true)) {
        return NextResponse.json({ error: "رابط الملف غير صالح" }, { status: 400 });
      }

      const homework = await prisma.homework.findUnique({ where: { id: homeworkId } });
      if (!homework || homework.classroomId !== student.classroomId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const existingSub = await prisma.homeworkSubmission.findUnique({
        where: { homeworkId_studentId: { homeworkId, studentId: student.id } },
      });

      if (existingSub && existingSub.status !== "NOT_SUBMITTED") {
        return NextResponse.json(
          { error: "تم تسليم هذا الواجب مسبقاً ولا يمكن إعادة تسليمه" },
          { status: 409 }
        );
      }

      let autoScore = 0;
      let hasEssay = false;
      let hasQuestions = false;

      if (homework.questionsJson) {
        const questions = JSON.parse(homework.questionsJson);
        hasQuestions = questions.length > 0;

        for (const q of questions) {
          if (q.type === "MCQ") {
            const studentAns = answers?.[q.id];
            if (studentAns !== undefined && Number(studentAns) === Number(q.correctIndex)) {
              autoScore += Number(q.points) || 0;
            }
          } else if (q.type === "ESSAY") {
            hasEssay = true;
          }
        }
      }

      const isFullyAutoGraded = hasQuestions && !hasEssay && !fileUrl;

      await prisma.homeworkSubmission.upsert({
        where: { homeworkId_studentId: { homeworkId, studentId: student.id } },
        update: {
          status: isFullyAutoGraded ? "GRADED" : "SUBMITTED",
          answersJson: answers ? JSON.stringify(answers) : null,
          autoScore: hasQuestions ? autoScore : null,
          score: isFullyAutoGraded ? autoScore : null,
          fileUrl: fileUrl || undefined,
          submittedAt: new Date(),
        },
        create: {
          homeworkId,
          studentId: student.id,
          status: isFullyAutoGraded ? "GRADED" : "SUBMITTED",
          answersJson: answers ? JSON.stringify(answers) : null,
          autoScore: hasQuestions ? autoScore : null,
          score: isFullyAutoGraded ? autoScore : null,
          fileUrl: fileUrl || null,
          submittedAt: new Date(),
        },
      });

      return NextResponse.json({ success: true, autoScore, isFullyAutoGraded });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}