import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1. Classroom
  const grade4 = await prisma.classroom.create({
    data: { nameAr: "الصف الرابع الابتدائي - أ", nameEn: "Grade 4 - Class A" },
  });

  // 2. Subjects
  const arabic = await prisma.subject.create({ data: { nameAr: "اللغة العربية", nameEn: "Arabic" } });
  const english = await prisma.subject.create({ data: { nameAr: "اللغة الإنجليزية", nameEn: "English" } });
  const science = await prisma.subject.create({ data: { nameAr: "العلوم", nameEn: "Science" } });
  const quran = await prisma.subject.create({ data: { nameAr: "القرآن الكريم", nameEn: "Quran" } });

  // 3. Parent & Student
  const parent = await prisma.user.create({
    data: {
      nameAr: "أيمن محمد",
      nameEn: "Ayman Mohamed",
      email: "parent@juzour.com",
      password: "123456",
      role: "PARENT",
    },
  });

  const nadaUser = await prisma.user.create({
    data: {
      nameAr: "ندى أيمن",
      nameEn: "Nada Ayman",
      email: "nada@juzour.com",
      password: "123456",
      role: "STUDENT",
    },
  });

  const nada = await prisma.student.create({
    data: { userId: nadaUser.id, classroomId: grade4.id },
  });

  await prisma.parentStudent.create({
    data: { parentId: parent.id, studentId: nada.id },
  });

  // 4. Today's Data (2026-11-25)
  const today = "2026-11-25";

  await prisma.lesson.createMany({
    data: [
      {
        classroomId: grade4.id,
        subjectId: arabic.id,
        titleAr: "عودة للقراءة مع الأسرة: جسر الأمل",
        titleEn: "Reading with Family: Bridge of Hope",
        date: today,
      },
      {
        classroomId: grade4.id,
        subjectId: english.id,
        titleAr: "Lessons 4&5: Writing / Think and Create",
        titleEn: "Lessons 4&5: Writing / Think and Create",
        date: today,
      },
    ],
  });

  await prisma.attendance.createMany({
    data: [
      { studentId: nada.id, subjectId: quran.id, date: today, status: "ON_TIME" },
      { studentId: nada.id, subjectId: science.id, date: today, status: "ON_TIME" },
      { studentId: nada.id, subjectId: arabic.id, date: today, status: "ON_TIME" },
      { studentId: nada.id, subjectId: english.id, date: today, status: "ON_TIME" },
    ],
  });

  await prisma.engagement.create({
    data: {
      studentId: nada.id,
      date: today,
      participation: 88,
      attention: 90,
      taskCompletion: 100,
    },
  });

  const hw1 = await prisma.homework.create({
    data: {
      classroomId: grade4.id,
      subjectId: arabic.id,
      titleAr: "المبتدأ والخبر المثنى",
      titleEn: "Dual Subject & Predicate",
      dueDate: "25-11-2026",
    },
  });

  await prisma.homeworkSubmission.create({
    data: {
      homeworkId: hw1.id,
      studentId: nada.id,
      status: "GRADED",
      score: 9.0,
    },
  });

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());