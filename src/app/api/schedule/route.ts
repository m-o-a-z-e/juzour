import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classroomId = searchParams.get("classroomId");

    if (currentUser.role === "STUDENT") {
      const ownClassroomId = currentUser.studentProfile?.classroomId;
      if (!ownClassroomId) return NextResponse.json({ slots: [] });

      const slots = await prisma.scheduleSlot.findMany({
        where: { classroomId: ownClassroomId },
        include: { subject: true, classroom: true },
        orderBy: [{ startTime: "asc" }],
      });
      return NextResponse.json({ slots });
    }

    if (currentUser.role === "PARENT") {
      const links = await prisma.parentStudent.findMany({
        where: { parentId: currentUser.id },
        select: { student: { select: { classroomId: true } } },
      });
      const allowedClassIds = [...new Set(links.map((l) => l.student.classroomId))];
      if (allowedClassIds.length === 0) return NextResponse.json({ slots: [] });

      if (classroomId && !allowedClassIds.includes(classroomId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const slots = await prisma.scheduleSlot.findMany({
        where: {
          classroomId: classroomId ? classroomId : { in: allowedClassIds },
        },
        include: { subject: true, classroom: true },
        orderBy: [{ startTime: "asc" }],
      });
      return NextResponse.json({ slots });
    }

    if (currentUser.role === "TEACHER") {
      if (!currentUser.isApproved) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const assignments = await prisma.teacherAssignment.findMany({
        where: { teacherId: currentUser.id },
      });
      if (assignments.length === 0) {
        return NextResponse.json({ slots: [] });
      }
      const slots = await prisma.scheduleSlot.findMany({
        where: {
          OR: assignments.map((a) => ({
            classroomId: a.classroomId,
            subjectId: a.subjectId,
          })),
        },
        include: { subject: true, classroom: true },
        orderBy: [{ startTime: "asc" }],
      });
      return NextResponse.json({ slots });
    }

    const slots = await prisma.scheduleSlot.findMany({
      where: classroomId ? { classroomId } : undefined,
      include: { subject: true, classroom: true },
      orderBy: [{ startTime: "asc" }],
    });

    return NextResponse.json({ slots });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load schedule" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || (currentUser.role !== "TEACHER" && currentUser.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { classroomId, subjectId, dayOfWeek, startTime, endTime, teacherName } = body;

    if (!classroomId || !subjectId || !dayOfWeek || !startTime || !endTime) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (currentUser.role === "TEACHER") {
      if (!currentUser.isApproved) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const assigned = await prisma.teacherAssignment.findUnique({
        where: {
          teacherId_classroomId_subjectId: {
            teacherId: currentUser.id,
            classroomId,
            subjectId,
          },
        },
      });
      if (!assigned) {
        return NextResponse.json({ error: "ليست لديك صلاحية على هذا الفصل والمادة" }, { status: 403 });
      }
    }

    const slot = await prisma.scheduleSlot.create({
      data: {
        classroomId,
        subjectId,
        dayOfWeek,
        startTime,
        endTime,
        teacherName: teacherName?.trim() || currentUser.nameAr,
      },
      include: { subject: true, classroom: true },
    });

    return NextResponse.json({ success: true, slot });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create slot" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || (currentUser.role !== "TEACHER" && currentUser.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing slot id" }, { status: 400 });

    if (currentUser.role === "TEACHER") {
      const slot = await prisma.scheduleSlot.findUnique({ where: { id } });
      if (!slot) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const assigned = await prisma.teacherAssignment.findUnique({
        where: {
          teacherId_classroomId_subjectId: {
            teacherId: currentUser.id,
            classroomId: slot.classroomId,
            subjectId: slot.subjectId,
          },
        },
      });
      if (!assigned) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    await prisma.scheduleSlot.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to delete slot" }, { status: 500 });
  }
}