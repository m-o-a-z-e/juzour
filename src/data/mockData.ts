export interface StudentReport {
  id: string;
  nameAr: string;
  nameEn: string;
  gradeAr: string;
  gradeEn: string;
  dayStatusAr: string;
  dayStatusEn: string;
  lessons: { subjectAr: string; subjectEn: string; titleAr: string; titleEn: string }[];
  attendance: { subjectAr: string; subjectEn: string; status: "ON_TIME" | "LATE" | "ABSENT" }[];
  engagement: {
    participation: number;
    attention: number;
    taskCompletion: number;
  };
  teacherComments: string[];
  achievement: {
    labelAr: string;
    labelEn: string;
    weeklyAvg: number;
    delta: number; // e.g. +9 or -2
  };
  homeworks: {
    subjectAr: string;
    subjectEn: string;
    titleAr: string;
    titleEn: string;
    dueDate: string;
    status: "SUBMITTED" | "NOT_SUBMITTED" | "GRADED";
    score?: string;
  }[];
  gradesToday: {
    subjectAr: string;
    subjectEn: string;
    titleAr: string;
    titleEn: string;
    score: string;
  }[];
  flags: string[]; // لو فاضي يظهر "All good today"
}

export const MOCK_CHILDREN: StudentReport[] = [
  {
    id: "nada",
    nameAr: "ندى أيمن",
    nameEn: "Nada Ayman",
    gradeAr: "الصف الرابع الابتدائي - أ",
    gradeEn: "Grade 4 - Class A",
    dayStatusAr: "يوم ممتاز",
    dayStatusEn: "Good day",
    lessons: [
      {
        subjectAr: "اللغة العربية",
        subjectEn: "Arabic",
        titleAr: "عودة للقراءة مع الأسرة: جسر الأمل",
        titleEn: "Reading with Family: Bridge of Hope",
      },
      {
        subjectAr: "اللغة الإنجليزية",
        subjectEn: "English",
        titleAr: "Lessons 4&5: Writing / Think and Create",
        titleEn: "Lessons 4&5: Writing / Think and Create",
      },
    ],
    attendance: [
      { subjectAr: "القرآن الكريم", subjectEn: "Quran", status: "ON_TIME" },
      { subjectAr: "العلوم", subjectEn: "Science", status: "ON_TIME" },
      { subjectAr: "اللغة العربية", subjectEn: "Arabic", status: "ON_TIME" },
      { subjectAr: "اللغة الإنجليزية", subjectEn: "English", status: "ON_TIME" },
    ],
    engagement: {
      participation: 88,
      attention: 90,
      taskCompletion: 100,
    },
    teacherComments: [],
    achievement: {
      labelAr: "مستوى ثابت",
      labelEn: "Steady",
      weeklyAvg: 79,
      delta: -2,
    },
    homeworks: [
      {
        subjectAr: "التربية الدينية",
        subjectEn: "Religion",
        titleAr: "كتابة آيات سورة القارعة",
        titleEn: "Write verses of Surah Al-Qari'ah",
        dueDate: "25-11-2026",
        status: "SUBMITTED",
      },
      {
        subjectAr: "الدراسات الاجتماعية",
        subjectEn: "Social Studies",
        titleAr: "عرف كل من مع ذكر مثال",
        titleEn: "Define each with an example",
        dueDate: "25-11-2026",
        status: "SUBMITTED",
      },
      {
        subjectAr: "العلوم",
        subjectEn: "Science",
        titleAr: "مراجعة على الضوء",
        titleEn: "Revision on Light",
        dueDate: "25-11-2026",
        status: "SUBMITTED",
      },
      {
        subjectAr: "اللغة العربية",
        subjectEn: "Arabic",
        titleAr: "المبتدأ والخبر المثنى",
        titleEn: "Dual Subject & Predicate",
        dueDate: "25-11-2026",
        status: "GRADED",
        score: "9.00 / 10.00",
      },
    ],
    gradesToday: [
      {
        subjectAr: "تكنولوجيا المعلومات",
        subjectEn: "ICT",
        titleAr: "صفحة 59 السؤال الأول",
        titleEn: "Page 59 Question 1",
        score: "10.00 / 10.00",
      },
      {
        subjectAr: "الرياضيات",
        subjectEn: "Math",
        titleAr: "الواجب صفحة 203",
        titleEn: "Homework p. 203",
        score: "10.00 / 10.00",
      },
      {
        subjectAr: "اللغة العربية",
        subjectEn: "Arabic",
        titleAr: "المبتدأ والخبر المثنى",
        titleEn: "Dual Subject & Predicate",
        score: "9.00 / 10.00",
      },
    ],
    flags: [],
  },
  {
    id: "ahmed",
    nameAr: "أحمد أيمن",
    nameEn: "Ahmed Ayman",
    gradeAr: "الصف الثاني الإعدادي - ب",
    gradeEn: "Grade 8 - Class B",
    dayStatusAr: "يحتاج متابعة",
    dayStatusEn: "Needs attention",
    lessons: [
      {
        subjectAr: "الرياضيات",
        subjectEn: "Math",
        titleAr: "ميل الخط المستقيم",
        titleEn: "Slope of a Straight Line",
      },
      {
        subjectAr: "اللغة العربية",
        subjectEn: "Arabic",
        titleAr: "حل تقييمات شاملة",
        titleEn: "Comprehensive Assessments",
      },
    ],
    attendance: [
      { subjectAr: "اللغة الإنجليزية", subjectEn: "English", status: "LATE" },
      { subjectAr: "اللغة الفرنسية", subjectEn: "French", status: "ABSENT" },
      { subjectAr: "الرياضيات", subjectEn: "Math", status: "LATE" },
      { subjectAr: "اللغة العربية", subjectEn: "Arabic", status: "ON_TIME" },
    ],
    engagement: {
      participation: 65,
      attention: 70,
      taskCompletion: 0,
    },
    teacherComments: [],
    achievement: {
      labelAr: "تحسن ملحوظ",
      labelEn: "Noticeable improvement",
      weeklyAvg: 99,
      delta: 9,
    },
    homeworks: [
      {
        subjectAr: "اللغة العربية",
        subjectEn: "Arabic",
        titleAr: "حل تقييمات شاملة",
        titleEn: "Comprehensive Assessments",
        dueDate: "25-11-2026",
        status: "NOT_SUBMITTED",
      },
      {
        subjectAr: "الرياضيات",
        subjectEn: "Math",
        titleAr: "ميل الخط المستقيم",
        titleEn: "Slope of a Straight Line",
        dueDate: "25-11-2026",
        status: "NOT_SUBMITTED",
      },
      {
        subjectAr: "اللغة الإنجليزية",
        subjectEn: "English",
        titleAr: "Homework p.24",
        titleEn: "Homework p.24",
        dueDate: "28-11-2026",
        status: "NOT_SUBMITTED",
      },
    ],
    gradesToday: [],
    flags: [
      "تأخير في اللغة الإنجليزية / Late to English",
      "غياب عن اللغة الفرنسية / Absent from French",
      "تأخير في الرياضيات / Late to Math",
      "3 واجبات لم يتم تسليمها بعد / 3 homework not submitted yet",
    ],
  },
];