import {
  pgTable,
  pgEnum,
  text,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  date,
  time,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */
export const userRoleEnum = pgEnum("user_role", ["ADMIN", "INSTRUCTOR", "STUDENT"]);
export const accountStatusEnum = pgEnum("account_status", [
  "ACTIVE",
  "INACTIVE",
  "PENDING_ACTIVATION",
]);
export const assignmentTypeEnum = pgEnum("assignment_type", [
  "LEARNER",
  "INSTRUCTOR",
  "TEACHING_ASSISTANT",
]);
export const assignmentStatusEnum = pgEnum("assignment_status", ["ACTIVE", "INACTIVE"]);
export const offeringStatusEnum = pgEnum("offering_status", ["DRAFT", "ACTIVE", "COMPLETED"]);
export const batchStatusEnum = pgEnum("batch_status", ["ACTIVE", "ARCHIVED"]);
export const materialTypeEnum = pgEnum("material_type", ["DOCUMENT", "VIDEO", "LINK", "OTHER"]);
export const submissionStatusEnum = pgEnum("submission_status", [
  "SUBMITTED",
  "LATE",
  "GRADED",
]);
export const questionTypeEnum = pgEnum("question_type", [
  "MULTIPLE_CHOICE",
  "TRUE_FALSE",
  "SHORT_ANSWER",
]);
export const attemptStatusEnum = pgEnum("attempt_status", ["IN_PROGRESS", "SUBMITTED", "GRADED"]);
export const attendanceStatusEnum = pgEnum("attendance_status", [
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
]);
export const announcementScopeEnum = pgEnum("announcement_scope", ["UNIVERSITY", "COURSE"]);
export const classTypeEnum = pgEnum("class_type", ["LECTURE", "LAB", "TUTORIAL", "SEMINAR"]);
export const gradeItemTypeEnum = pgEnum("grade_item_type", [
  "ASSIGNMENT",
  "QUIZ",
  "MIDTERM",
  "FINAL",
  "PROJECT",
  "OTHER",
]);

/* ------------------------------------------------------------------ */
/* University & academic structure                                    */
/* ------------------------------------------------------------------ */
export const university = pgTable("university", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 160 }).notNull(),
  shortName: varchar("short_name", { length: 24 }).notNull().default("UniSphere"),
  code: varchar("code", { length: 24 }).notNull().default("USPH"),
  tagline: varchar("tagline", { length: 200 }),
  address: text("address"),
  contactEmail: varchar("contact_email", { length: 160 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const departments = pgTable(
  "departments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 160 }).notNull(),
    code: varchar("code", { length: 24 }).notNull(),
    description: text("description"),
    icon: varchar("icon", { length: 40 }).default("building-2"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("departments_code_uq").on(t.code)]
);

export const programs = pgTable(
  "programs",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 160 }).notNull(),
    code: varchar("code", { length: 24 }).notNull(),
    departmentId: integer("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "restrict" }),
    degreeLevel: varchar("degree_level", { length: 32 }).notNull().default("BACHELOR"),
    durationYears: integer("duration_years").notNull().default(4),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("programs_code_uq").on(t.code), index("programs_dept_idx").on(t.departmentId)]
);

export const studentBatches = pgTable(
  "student_batches",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 80 }).notNull(), // e.g. "2026 Batch"
    code: varchar("code", { length: 40 }).notNull(), // e.g. "BSCS-2026"
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "restrict" }),
    admissionYear: integer("admission_year").notNull(),
    currentStudyYear: integer("current_study_year").notNull().default(1),
    status: batchStatusEnum("status").notNull().default("ACTIVE"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("batches_code_uq").on(t.code),
    index("batches_program_idx").on(t.programId),
  ]
);

export const academicYears = pgTable(
  "academic_years",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 40 }).notNull(), // "2026–2027"
    code: varchar("code", { length: 24 }).notNull(), // "AY-2026-27"
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("academic_years_code_uq").on(t.code)]
);

/* Permanent course definition (independent of offering) */
export const courses = pgTable(
  "courses",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    code: varchar("code", { length: 24 }).notNull(), // CS-101
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    credits: numeric("credits", { precision: 3, scale: 1 }).notNull().default("3.0"),
    departmentId: integer("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "restrict" }),
    icon: varchar("icon", { length: 40 }).default("book-open"),
    color: varchar("color", { length: 20 }).default("#6D3BEE"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("courses_code_uq").on(t.code), index("courses_dept_idx").on(t.departmentId)]
);

/* Curriculum: which program studies which course in which year */
export const programCourses = pgTable(
  "program_courses",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    studyYear: integer("study_year").notNull().default(1),
    semester: varchar("semester", { length: 20 }).notNull().default("ANNUAL"), // FALL/SPRING/ANNUAL
    isRequired: boolean("is_required").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("program_courses_uq").on(t.programId, t.courseId)]
);

/* Actual course being taught: course + academic year + section + batch */
export const courseOfferings = pgTable(
  "course_offerings",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "restrict" }),
    academicYearId: integer("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "restrict" }),
    batchId: integer("batch_id").references(() => studentBatches.id, { onDelete: "set null" }),
    programId: integer("program_id").references(() => programs.id, { onDelete: "set null" }),
    section: varchar("section", { length: 12 }).notNull().default("A"),
    room: varchar("room", { length: 60 }),
    scheduleLabel: varchar("schedule_label", { length: 120 }),
    status: offeringStatusEnum("status").notNull().default("ACTIVE"),
    startDate: date("start_date"),
    endDate: date("end_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("offerings_uq").on(t.courseId, t.academicYearId, t.section, t.batchId),
    index("offerings_year_idx").on(t.academicYearId),
    index("offerings_batch_idx").on(t.batchId),
  ]
);

/* ------------------------------------------------------------------ */
/* Users & profiles                                                    */
/* ------------------------------------------------------------------ */
export const users = pgTable(
  "users",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 160 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("STUDENT"),
    status: accountStatusEnum("status").notNull().default("ACTIVE"),
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    title: varchar("title", { length: 40 }), // Dr., Prof.
    phone: varchar("phone", { length: 40 }),
    avatarColor: varchar("avatar_color", { length: 20 }).default("#6D3BEE"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email)]
);

export const studentProfiles = pgTable(
  "student_profiles",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rollNo: varchar("roll_no", { length: 40 }).notNull(),
    programId: integer("program_id").references(() => programs.id, { onDelete: "set null" }),
    batchId: integer("batch_id").references(() => studentBatches.id, { onDelete: "set null" }),
    currentStudyYear: integer("current_study_year").notNull().default(1),
    gpa: numeric("gpa", { precision: 3, scale: 2 }).notNull().default("0.00"),
    admissionDate: date("admission_date"),
  },
  (t) => [
    uniqueIndex("student_profiles_user_uq").on(t.userId),
    uniqueIndex("student_profiles_roll_uq").on(t.rollNo),
  ]
);

export const teacherProfiles = pgTable(
  "teacher_profiles",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    employeeNo: varchar("employee_no", { length: 40 }).notNull(),
    departmentId: integer("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    designation: varchar("designation", { length: 120 }).default("Lecturer"),
    specialization: varchar("specialization", { length: 160 }),
  },
  (t) => [
    uniqueIndex("teacher_profiles_user_uq").on(t.userId),
    uniqueIndex("teacher_profiles_emp_uq").on(t.employeeNo),
  ]
);

/* Centralized course assignment (single source of truth for enrollment) */
export const courseAssignments = pgTable(
  "course_assignments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: assignmentTypeEnum("type").notNull(),
    status: assignmentStatusEnum("status").notNull().default("ACTIVE"),
    assignedById: integer("assigned_by_id").references(() => users.id, { onDelete: "set null" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
    removedAt: timestamp("removed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("course_assignments_uq").on(t.offeringId, t.userId, t.type),
    index("course_assignments_user_idx").on(t.userId),
    index("course_assignments_offering_idx").on(t.offeringId),
  ]
);

/* ------------------------------------------------------------------ */
/* Learning management                                                 */
/* ------------------------------------------------------------------ */
export const materials = pgTable(
  "materials",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    type: materialTypeEnum("type").notNull().default("DOCUMENT"),
    fileUrl: text("file_url"),
    fileName: varchar("file_name", { length: 240 }),
    fileSize: integer("file_size"),
    uploadedById: integer("uploaded_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("materials_offering_idx").on(t.offeringId)]
);

export const assignments = pgTable(
  "assignments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    maxPoints: integer("max_points").notNull().default(100),
    createdById: integer("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("assignments_offering_idx").on(t.offeringId)]
);

export const submissions = pgTable(
  "submissions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    assignmentId: integer("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content"),
    fileUrl: text("file_url"),
    fileName: varchar("file_name", { length: 240 }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    status: submissionStatusEnum("status").notNull().default("SUBMITTED"),
    pointsEarned: integer("points_earned"),
    feedback: text("feedback"),
    gradedById: integer("graded_by_id").references(() => users.id, { onDelete: "set null" }),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("submissions_uq").on(t.assignmentId, t.studentId)]
);

export const quizzes = pgTable(
  "quizzes",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    openAt: timestamp("open_at", { withTimezone: true }),
    closeAt: timestamp("close_at", { withTimezone: true }),
    durationMinutes: integer("duration_minutes").notNull().default(20),
    maxPoints: integer("max_points").notNull().default(100),
    createdById: integer("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("quizzes_offering_idx").on(t.offeringId)]
);

export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    quizId: integer("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    type: questionTypeEnum("type").notNull().default("MULTIPLE_CHOICE"),
    text: text("question_text").notNull(),
    options: jsonb("options").$type<string[]>(),
    correctIndex: integer("correct_index"),
    correctText: text("correct_text"),
    points: integer("points").notNull().default(10),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (t) => [index("quiz_questions_quiz_idx").on(t.quizId)]
);

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    quizId: integer("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    answers: jsonb("answers").$type<Record<string, string>>().notNull().default({}),
    score: integer("score").notNull().default(0),
    maxScore: integer("max_score").notNull().default(0),
    status: attemptStatusEnum("status").notNull().default("SUBMITTED"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("quiz_attempts_uq").on(t.quizId, t.studentId)]
);

export const attendanceSessions = pgTable(
  "attendance_sessions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    date: date("session_date").notNull(),
    topic: varchar("topic", { length: 200 }),
    createdById: integer("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("att_sessions_offering_idx").on(t.offeringId)]
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: attendanceStatusEnum("status").notNull().default("PRESENT"),
    markedById: integer("marked_by_id").references(() => users.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("attendance_records_uq").on(t.sessionId, t.studentId)]
);

export const grades = pgTable(
  "grades",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemType: gradeItemTypeEnum("item_type").notNull().default("OTHER"),
    title: varchar("title", { length: 200 }).notNull(),
    score: numeric("score", { precision: 6, scale: 2 }).notNull(),
    maxScore: numeric("max_score", { precision: 6, scale: 2 }).notNull().default("100"),
    letterGrade: varchar("letter_grade", { length: 4 }),
    term: varchar("term", { length: 40 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("grades_offering_idx").on(t.offeringId),
    index("grades_student_idx").on(t.studentId),
  ]
);

export const announcements = pgTable(
  "announcements",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    scope: announcementScopeEnum("scope").notNull().default("COURSE"),
    universityId: integer("university_id").references(() => university.id, { onDelete: "cascade" }),
    offeringId: integer("offering_id").references(() => courseOfferings.id, {
      onDelete: "cascade",
    }),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("announcements_offering_idx").on(t.offeringId)]
);

export const classSessions = pgTable(
  "class_sessions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    offeringId: integer("offering_id")
      .notNull()
      .references(() => courseOfferings.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    classType: classTypeEnum("class_type").notNull().default("LECTURE"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    room: varchar("room", { length: 60 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("class_sessions_offering_idx").on(t.offeringId)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body"),
    href: varchar("href", { length: 240 }),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    actorName: varchar("actor_name", { length: 160 }),
    action: varchar("action", { length: 80 }).notNull(),
    entity: varchar("entity", { length: 80 }).notNull(),
    entityId: varchar("entity_id", { length: 80 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)]
);

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */
export const departmentsRelations = relations(departments, ({ many }) => ({
  programs: many(programs),
  courses: many(courses),
  teachers: many(teacherProfiles),
}));

export const programsRelations = relations(programs, ({ one, many }) => ({
  department: one(departments, { fields: [programs.departmentId], references: [departments.id] }),
  batches: many(studentBatches),
  curriculum: many(programCourses),
}));

export const studentBatchesRelations = relations(studentBatches, ({ one, many }) => ({
  program: one(programs, { fields: [studentBatches.programId], references: [programs.id] }),
  students: many(studentProfiles),
  offerings: many(courseOfferings),
}));

export const academicYearsRelations = relations(academicYears, ({ many }) => ({
  offerings: many(courseOfferings),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  department: one(departments, { fields: [courses.departmentId], references: [departments.id] }),
  curriculum: many(programCourses),
  offerings: many(courseOfferings),
}));

export const programCoursesRelations = relations(programCourses, ({ one }) => ({
  program: one(programs, { fields: [programCourses.programId], references: [programs.id] }),
  course: one(courses, { fields: [programCourses.courseId], references: [courses.id] }),
}));

export const courseOfferingsRelations = relations(courseOfferings, ({ one, many }) => ({
  course: one(courses, { fields: [courseOfferings.courseId], references: [courses.id] }),
  academicYear: one(academicYears, {
    fields: [courseOfferings.academicYearId],
    references: [academicYears.id],
  }),
  batch: one(studentBatches, { fields: [courseOfferings.batchId], references: [studentBatches.id] }),
  program: one(programs, { fields: [courseOfferings.programId], references: [programs.id] }),
  assignments: many(courseAssignments),
  materials: many(materials),
  assignmentsList: many(assignments),
  quizzes: many(quizzes),
  attendanceSessions: many(attendanceSessions),
  grades: many(grades),
  announcements: many(announcements),
  classSessions: many(classSessions),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  studentProfile: one(studentProfiles, { fields: [users.id], references: [studentProfiles.userId] }),
  teacherProfile: one(teacherProfiles, { fields: [users.id], references: [teacherProfiles.userId] }),
  courseAssignments: many(courseAssignments),
  notifications: many(notifications),
  auditLogs: many(auditLogs),
}));

export const courseAssignmentsRelations = relations(courseAssignments, ({ one }) => ({
  offering: one(courseOfferings, {
    fields: [courseAssignments.offeringId],
    references: [courseOfferings.id],
  }),
  user: one(users, { fields: [courseAssignments.userId], references: [users.id] }),
}));

export const submissionsRelations = relations(submissions, ({ one }) => ({
  assignment: one(assignments, { fields: [submissions.assignmentId], references: [assignments.id] }),
  student: one(users, { fields: [submissions.studentId], references: [users.id] }),
}));

export const quizAttemptsRelations = relations(quizAttempts, ({ one }) => ({
  quiz: one(quizzes, { fields: [quizAttempts.quizId], references: [quizzes.id] }),
  student: one(users, { fields: [quizAttempts.studentId], references: [users.id] }),
}));

export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  session: one(attendanceSessions, {
    fields: [attendanceRecords.sessionId],
    references: [attendanceSessions.id],
  }),
  student: one(users, { fields: [attendanceRecords.studentId], references: [users.id] }),
}));

export const announcementsRelations = relations(announcements, ({ one }) => ({
  offering: one(courseOfferings, {
    fields: [announcements.offeringId],
    references: [courseOfferings.id],
  }),
  author: one(users, { fields: [announcements.authorId], references: [users.id] }),
}));

export type UserRow = typeof users.$inferSelect;
export type CourseOfferingRow = typeof courseOfferings.$inferSelect;
export type CourseAssignmentRow = typeof courseAssignments.$inferSelect;
