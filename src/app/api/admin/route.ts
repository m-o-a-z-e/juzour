import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { safeUserSelect } from "@/lib/security";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [classrooms, subjects, teachers, parents, students] = await Promise.all([
      prisma.classroom.findMany({
        include: {
          _count: { select: { students: true, subjects: true } },
        },
        orderBy: { nameAr: "asc" },
      }),
      prisma.subject.findMany({
        include: {
          classrooms: {
            include: { classroom: true },
          },
        },
        orderBy: { nameAr: "asc" },
      }),
      prisma.user.findMany({
        where: { role: "TEACHER" },
        select: {
          ...safeUserSelect,
          teacherAssignments: {
            include: {
              classroom: true,
              subject: true,
            },
          },
        },
        orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
      }),
      prisma.user.findMany({
        where: { role: "PARENT" },
        select: {
          ...safeUserSelect,
          parentLinks: {
            include: {
              student: {
                include: {
                  user: { select: safeUserSelect },
                  classroom: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.student.findMany({
        include: {
          user: { select: safeUserSelect },
          classroom: true,
          parents: {
            include: { parent: { select: safeUserSelect } },
          },
        },
        orderBy: { user: { createdAt: "desc" } },
      }),
    ]);

    const pendingTeachers = teachers.filter((t) => !t.isApproved).length;

    return NextResponse.json({
      stats: {
        students: students.length,
        teachers: teachers.length,
        pendingTeachers,
        parents: parents.length,
        classrooms: classrooms.length,
        subjects: subjects.length,
      },
      classrooms,
      subjects,
      teachers,
      parents,
      students,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load admin data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { type } = body;

    if (type === "UPDATE_USER") {
      const { userId, nameAr, nameEn, email, newPassword } = body;
      if (!userId || !nameAr?.trim() || !email?.trim()) {
        return NextResponse.json({ error: "الاسم والبريد الإلكتروني مطلوبان" }, { status: 400 });
      }

      if (newPassword?.trim() && newPassword.trim().length < 6) {
        return NextResponse.json(
          { error: "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل" },
          { status: 400 }
        );
      }

      const updateData: {
        nameAr: string;
        nameEn: string;
        email: string;
        password?: string;
      } = {
        nameAr: nameAr.trim(),
        nameEn: nameEn?.trim() || nameAr.trim(),
        email: email.trim().toLowerCase(),
      };

      if (newPassword?.trim()) {
        updateData.password = hashPassword(newPassword.trim());
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: safeUserSelect,
      });

      return NextResponse.json({ success: true, user: updated });
    }

    if (type === "BULK_IMPORT_STUDENTS") {
      const rows = Array.isArray(body.rows) ? body.rows : [];
      if (rows.length === 0) {
        return NextResponse.json({ error: "الملف لا يحتوي على بيانات" }, { status: 400 });
      }

      const existingClassrooms = await prisma.classroom.findMany();
      const classroomByName = new Map<string, string>();
      existingClassrooms.forEach((c) => {
        classroomByName.set(c.nameAr.trim().toLowerCase(), c.id);
        classroomByName.set(c.nameEn.trim().toLowerCase(), c.id);
      });

      let createdStudents = 0;
      let createdParents = 0;
      let createdClassrooms = 0;
      const skipped: { row: number; email: string; reason: string }[] = [];

      for (let i = 0; i < rows.length; i++) {
        const raw = rows[i] || {};
        const rowNum = i + 2;

        const studentNameAr = String(raw.studentNameAr || "").trim();
        const studentNameEn = String(raw.studentNameEn || studentNameAr).trim();
        const studentEmail = String(raw.studentEmail || "").trim().toLowerCase();
        const studentPassword = String(raw.studentPassword || "123456").trim();
        const classroomName = String(raw.classroomName || raw.classroomNameAr || "").trim();

        const parentNameAr = String(raw.parentNameAr || "").trim();
        const parentNameEn = String(raw.parentNameEn || parentNameAr).trim();
        const parentEmail = String(raw.parentEmail || "").trim().toLowerCase();
        const parentPassword = String(raw.parentPassword || "123456").trim();

        if (!studentNameAr || !studentEmail || !classroomName) {
          skipped.push({
            row: rowNum,
            email: studentEmail || "-",
            reason: "بيانات ناقصة (الاسم أو الإيميل أو الفصل)",
          });
          continue;
        }

        const existingStudentUser = await prisma.user.findUnique({
          where: { email: studentEmail },
          select: { id: true },
        });
        if (existingStudentUser) {
          skipped.push({
            row: rowNum,
            email: studentEmail,
            reason: "البريد الإلكتروني مسجل مسبقاً",
          });
          continue;
        }

        let classroomId = classroomByName.get(classroomName.toLowerCase());
        if (!classroomId) {
          const newCls = await prisma.classroom.create({
            data: { nameAr: classroomName, nameEn: classroomName },
          });
          classroomId = newCls.id;
          classroomByName.set(classroomName.toLowerCase(), classroomId);
          createdClassrooms++;
        }

        let parentUserId: string | null = null;
        if (parentEmail) {
          const existingParent = await prisma.user.findUnique({
            where: { email: parentEmail },
            select: { id: true, role: true },
          });
          if (existingParent) {
            if (existingParent.role === "PARENT") {
              parentUserId = existingParent.id;
            }
          } else {
            const newParent = await prisma.user.create({
              data: {
                nameAr: parentNameAr || `ولي أمر ${studentNameAr}`,
                nameEn: parentNameEn || `Parent of ${studentNameEn}`,
                email: parentEmail,
                password: hashPassword(parentPassword),
                role: "PARENT",
                isApproved: true,
              },
              select: { id: true },
            });
            parentUserId = newParent.id;
            createdParents++;
          }
        }

        await prisma.$transaction(async (tx) => {
          const stUser = await tx.user.create({
            data: {
              nameAr: studentNameAr,
              nameEn: studentNameEn,
              email: studentEmail,
              password: hashPassword(studentPassword),
              role: "STUDENT",
              isApproved: true,
            },
            select: { id: true },
          });

          const student = await tx.student.create({
            data: {
              userId: stUser.id,
              classroomId: classroomId!,
            },
          });

          if (parentUserId) {
            await tx.parentStudent.upsert({
              where: { parentId_studentId: { parentId: parentUserId, studentId: student.id } },
              update: {},
              create: { parentId: parentUserId, studentId: student.id },
            });
          }
        });

        createdStudents++;
      }

      return NextResponse.json({
        success: true,
        summary: {
          totalRows: rows.length,
          createdStudents,
          createdParents,
          createdClassrooms,
          skipped,
        },
      });
    }

    if (type === "CREATE_CLASSROOM") {
      const { nameAr, nameEn } = body;
      if (!nameAr?.trim()) {
        return NextResponse.json({ error: "Classroom name is required" }, { status: 400 });
      }
      const classroom = await prisma.classroom.create({
        data: {
          nameAr: nameAr.trim(),
          nameEn: nameEn?.trim() || nameAr.trim(),
        },
      });
      return NextResponse.json({ success: true, classroom });
    }

    if (type === "CREATE_SUBJECT") {
      const { nameAr, nameEn, classroomIds } = body;
      if (!nameAr?.trim()) {
        return NextResponse.json({ error: "Subject name is required" }, { status: 400 });
      }
      const ids: string[] = Array.isArray(classroomIds) ? classroomIds : [];
      const subject = await prisma.subject.create({
        data: {
          nameAr: nameAr.trim(),
          nameEn: nameEn?.trim() || nameAr.trim(),
          classrooms: {
            create: ids.map((classroomId) => ({ classroomId })),
          },
        },
      });
      return NextResponse.json({ success: true, subject });
    }

    if (type === "TOGGLE_SUBJECT_CLASSROOM") {
      const { subjectId, classroomId } = body;
      if (!subjectId || !classroomId) {
        return NextResponse.json({ error: "Missing subject or classroom" }, { status: 400 });
      }

      const existing = await prisma.classroomSubject.findUnique({
        where: { classroomId_subjectId: { classroomId, subjectId } },
      });

      if (existing) {
        await prisma.classroomSubject.delete({
          where: { classroomId_subjectId: { classroomId, subjectId } },
        });
      } else {
        await prisma.classroomSubject.create({
          data: { classroomId, subjectId },
        });
      }

      return NextResponse.json({ success: true });
    }

    if (type === "TOGGLE_TEACHER_APPROVAL") {
      const { teacherId, isApproved } = body;
      if (!teacherId || typeof isApproved !== "boolean") {
        return NextResponse.json({ error: "Invalid teacher approval request" }, { status: 400 });
      }
      const teacher = await prisma.user.update({
        where: { id: teacherId },
        data: { isApproved },
        select: safeUserSelect,
      });
      return NextResponse.json({ success: true, teacher });
    }

    if (type === "ASSIGN_TEACHER") {
      const { teacherId, classroomId, subjectId } = body;
      if (!teacherId || !classroomId || !subjectId) {
        return NextResponse.json({ error: "اختر الفصل والمادة أولاً" }, { status: 400 });
      }
      await prisma.teacherAssignment.upsert({
        where: {
          teacherId_classroomId_subjectId: { teacherId, classroomId, subjectId },
        },
        update: {},
        create: { teacherId, classroomId, subjectId },
      });
      return NextResponse.json({ success: true });
    }

    if (type === "REMOVE_TEACHER_ASSIGNMENT") {
      const { assignmentId } = body;
      if (!assignmentId) {
        return NextResponse.json({ error: "Missing assignment id" }, { status: 400 });
      }
      await prisma.teacherAssignment.delete({ where: { id: assignmentId } });
      return NextResponse.json({ success: true });
    }

    if (type === "CREATE_TEACHER" || type === "CREATE_PARENT") {
      const { nameAr, nameEn, email, password } = body;
      if (!nameAr?.trim() || !email?.trim() || !password?.trim()) {
        return NextResponse.json({ error: "All fields are required" }, { status: 400 });
      }
      const user = await prisma.user.create({
        data: {
          nameAr: nameAr.trim(),
          nameEn: nameEn?.trim() || nameAr.trim(),
          email: email.trim().toLowerCase(),
          password: hashPassword(password.trim()),
          role: type === "CREATE_TEACHER" ? "TEACHER" : "PARENT",
          isApproved: true,
        },
        select: safeUserSelect,
      });
      return NextResponse.json({ success: true, user });
    }

    if (type === "CREATE_STUDENT") {
      const { nameAr, nameEn, email, password, classroomId, parentId } = body;
      if (!nameAr?.trim() || !email?.trim() || !password?.trim() || !classroomId) {
        return NextResponse.json({ error: "Missing required student fields" }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            nameAr: nameAr.trim(),
            nameEn: nameEn?.trim() || nameAr.trim(),
            email: email.trim().toLowerCase(),
            password: hashPassword(password.trim()),
            role: "STUDENT",
            isApproved: true,
          },
          select: safeUserSelect,
        });

        const student = await tx.student.create({
          data: {
            userId: user.id,
            classroomId,
          },
        });

        if (parentId) {
          await tx.parentStudent.create({
            data: {
              parentId,
              studentId: student.id,
            },
          });
        }

        return { user, student };
      });

      return NextResponse.json({ success: true, ...result });
    }

    if (type === "UPDATE_STUDENT_CLASSROOM") {
      const { studentId, classroomId } = body;
      if (!studentId || !classroomId) {
        return NextResponse.json({ error: "Missing student or classroom" }, { status: 400 });
      }
      const student = await prisma.student.update({
        where: { id: studentId },
        data: { classroomId },
      });
      return NextResponse.json({ success: true, student });
    }

    if (type === "LINK_PARENT_STUDENT") {
      const { parentId, studentId } = body;
      if (!parentId || !studentId) {
        return NextResponse.json({ error: "Select both parent and student" }, { status: 400 });
      }
      await prisma.parentStudent.upsert({
        where: { parentId_studentId: { parentId, studentId } },
        update: {},
        create: { parentId, studentId },
      });
      return NextResponse.json({ success: true });
    }

    if (type === "UNLINK_PARENT_STUDENT") {
      const { parentId, studentId } = body;
      await prisma.parentStudent.delete({
        where: { parentId_studentId: { parentId, studentId } },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action type" }, { status: 400 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "البريد الإلكتروني مستخدم بالفعل" }, { status: 409 });
    }
    console.error(error);
    return NextResponse.json({ error: "Operation failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const entity = searchParams.get("entity");
    const id = searchParams.get("id");

    if (!entity || !id) {
      return NextResponse.json({ error: "Missing entity or id" }, { status: 400 });
    }

    if (entity === "USER") {
      if (id === admin.id) {
        return NextResponse.json({ error: "لا يمكن حذف حساب الإدارة الحالي" }, { status: 400 });
      }
      await prisma.user.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    if (entity === "CLASSROOM") {
      const count = await prisma.student.count({ where: { classroomId: id } });
      if (count > 0) {
        return NextResponse.json(
          { error: "لا يمكن حذف فصل يحتوي على طلاب. انقل الطلاب لفصل آخر أولاً." },
          { status: 400 }
        );
      }
      await prisma.classroom.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    if (entity === "SUBJECT") {
      await prisma.subject.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid entity" }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "لا يمكن حذف هذا العنصر لارتباطه ببيانات أخرى في النظام" },
      { status: 400 }
    );
  }
}