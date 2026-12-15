import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

async function getTeacherClassroomIds(teacherId: string) {
  const assignments = await prisma.teacherAssignment.findMany({
    where: { teacherId },
    select: { classroomId: true },
  });
  return [...new Set(assignments.map((a) => a.classroomId))];
}

async function canTeacherAccessParent(teacherId: string, parentId: string): Promise<boolean> {
  const classroomIds = await getTeacherClassroomIds(teacherId);
  if (classroomIds.length === 0) return false;

  const link = await prisma.parentStudent.findFirst({
    where: {
      parentId,
      student: { classroomId: { in: classroomIds } },
    },
  });

  return Boolean(link);
}

export async function GET(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (currentUser.role === "STUDENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (currentUser.role === "TEACHER" && !currentUser.isApproved) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const unreadOnly = searchParams.get("unreadCount");
    const listParents = searchParams.get("listParents");
    const parentIdParam = searchParams.get("parentId");
    const markRead = searchParams.get("markRead") === "true";

    if (unreadOnly === "true") {
      if (currentUser.role === "PARENT") {
        const unreadCount = await prisma.chatMessage.count({
          where: {
            parentId: currentUser.id,
            senderRole: "TEACHER",
            isRead: false,
          },
        });
        return NextResponse.json({ unreadCount });
      }

      if (currentUser.role === "TEACHER") {
        const classroomIds = await getTeacherClassroomIds(currentUser.id);
        if (classroomIds.length === 0) return NextResponse.json({ unreadCount: 0 });

        const unreadCount = await prisma.chatMessage.count({
          where: {
            senderRole: "PARENT",
            isRead: false,
            parent: {
              parentLinks: {
                some: { student: { classroomId: { in: classroomIds } } },
              },
            },
          },
        });
        return NextResponse.json({ unreadCount });
      }

      const unreadCount = await prisma.chatMessage.count({
        where: { senderRole: "PARENT", isRead: false },
      });
      return NextResponse.json({ unreadCount });
    }

    if (listParents === "true") {
      if (currentUser.role !== "TEACHER" && currentUser.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      let classroomIds: string[] | null = null;
      if (currentUser.role === "TEACHER") {
        classroomIds = await getTeacherClassroomIds(currentUser.id);
        if (classroomIds.length === 0) {
          return NextResponse.json({ parents: [] });
        }
      }

      const parents = await prisma.user.findMany({
        where: {
          role: "PARENT",
          ...(classroomIds
            ? {
                parentLinks: {
                  some: {
                    student: { classroomId: { in: classroomIds } },
                  },
                },
              }
            : {}),
        },
        select: {
          id: true,
          nameAr: true,
          nameEn: true,
          email: true,
          parentLinks: {
            include: {
              student: {
                include: {
                  user: { select: { nameAr: true, nameEn: true } },
                },
              },
            },
          },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
          _count: {
            select: {
              messages: {
                where: { senderRole: "PARENT", isRead: false },
              },
            },
          },
        },
      });

      const formatted = parents.map((p) => ({
        id: p.id,
        nameAr: p.nameAr,
        nameEn: p.nameEn,
        email: p.email,
        childrenNames: p.parentLinks.map((l) => l.student.user.nameAr).join("، "),
        lastMessage: p.messages[0]?.content || null,
        lastMessageAt: p.messages[0]?.createdAt || null,
        unreadCount: p._count.messages,
      }));

      return NextResponse.json({ parents: formatted });
    }

    const targetParentId = currentUser.role === "PARENT" ? currentUser.id : parentIdParam;
    if (!targetParentId) {
      return NextResponse.json({ messages: [], parentId: null });
    }

    if (currentUser.role === "TEACHER") {
      const allowed = await canTeacherAccessParent(currentUser.id, targetParentId);
      if (!allowed) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const parent = await prisma.user.findFirst({
      where: { id: targetParentId, role: "PARENT" },
      select: { id: true, nameAr: true, nameEn: true },
    });

    if (!parent) {
      return NextResponse.json({ messages: [], parentId: null });
    }

    if (markRead) {
      await prisma.chatMessage.updateMany({
        where: {
          parentId: parent.id,
          senderRole: currentUser.role === "PARENT" ? "TEACHER" : "PARENT",
          isRead: false,
        },
        data: { isRead: true },
      });
    }

    const messages = await prisma.chatMessage.findMany({
      where: { parentId: parent.id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      parentId: parent.id,
      parentNameAr: parent.nameAr,
      parentNameEn: parent.nameEn,
      messages,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load chat" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (currentUser.role === "STUDENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (currentUser.role === "TEACHER" && !currentUser.isApproved) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { parentId, content } = body;

    if (!content?.trim() || content.trim().length > 2000) {
      return NextResponse.json({ error: "نص الرسالة غير صالح" }, { status: 400 });
    }

    const targetParentId = currentUser.role === "PARENT" ? currentUser.id : parentId;
    if (!targetParentId) {
      return NextResponse.json({ error: "Parent is required" }, { status: 400 });
    }

    if (currentUser.role === "TEACHER") {
      const allowed = await canTeacherAccessParent(currentUser.id, targetParentId);
      if (!allowed) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const parent = await prisma.user.findFirst({
      where: { id: targetParentId, role: "PARENT" },
      select: { id: true },
    });

    if (!parent) {
      return NextResponse.json({ error: "Parent not found" }, { status: 404 });
    }

    const senderRole = currentUser.role === "PARENT" ? "PARENT" : "TEACHER";

    const message = await prisma.chatMessage.create({
      data: {
        parentId: parent.id,
        senderRole,
        senderName: currentUser.nameAr,
        content: content.trim(),
        isRead: false,
      },
    });

    return NextResponse.json({ success: true, message });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}