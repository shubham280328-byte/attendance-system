import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, studentsTable } from "@workspace/db";
import { eq, and, gte, lte, inArray, sql } from "drizzle-orm";

const router = Router();

/**
 * GET /api/attendance/class-session
 * Get students for a class and their attendance status on a given date.
 * Must be registered BEFORE /attendance/:id
 */
router.get("/attendance/class-session", async (req, res) => {
  const { department, semester, section, date } = req.query as Record<string, string>;
  if (!department || !semester || !section || !date) {
    res.status(400).json({ error: "department, semester, section, and date are required" });
    return;
  }

  const students = await db
    .select()
    .from(studentsTable)
    .where(
      and(
        eq(studentsTable.department, department),
        eq(studentsTable.semester, semester),
        eq(studentsTable.section, section),
      ),
    )
    .orderBy(studentsTable.rollNumber);

  if (students.length === 0) {
    res.json([]);
    return;
  }

  const studentIds = students.map((s) => s.id);
  const existingRecords = await db
    .select()
    .from(attendanceTable)
    .where(
      and(
        inArray(attendanceTable.studentId, studentIds),
        eq(attendanceTable.date, date),
      ),
    );

  const recordMap = new Map(existingRecords.map((r) => [r.studentId, r]));

  const entries = students.map((s) => {
    const record = recordMap.get(s.id);
    return {
      studentId: s.id,
      fullName: s.fullName,
      rollNumber: s.rollNumber,
      attendanceId: record?.id ?? null,
      status: record?.status ?? "unmarked",
      remarks: record?.remarks ?? null,
    };
  });

  res.json(entries);
});

/**
 * POST /api/attendance/mark
 * Bulk mark/update attendance for a class session (upsert by studentId + date)
 */
router.post("/attendance/mark", async (req, res) => {
  const { department, semester, section, date, entries } = req.body as {
    department: string;
    semester: string;
    section: string;
    date: string;
    entries: Array<{ studentId: number; status: string; remarks?: string }>;
  };

  if (!date || !entries || !Array.isArray(entries) || entries.length === 0) {
    res.status(400).json({ error: "date and entries are required" });
    return;
  }

  // Upsert each entry: insert or update on conflict
  for (const entry of entries) {
    await db
      .insert(attendanceTable)
      .values({
        studentId: entry.studentId,
        date,
        status: entry.status,
        remarks: entry.remarks ?? null,
      })
      .onConflictDoUpdate({
        target: [attendanceTable.studentId, attendanceTable.date],
        set: {
          status: entry.status,
          remarks: entry.remarks ?? null,
          updatedAt: new Date(),
        },
      });
  }

  res.json({ message: `Attendance saved for ${entries.length} students on ${date}` });
});

/**
 * PUT /api/attendance/:id
 * Update a single attendance record
 */
router.put("/attendance/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db.select().from(attendanceTable).where(eq(attendanceTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Attendance record not found" });
    return;
  }

  const [updated] = await db
    .update(attendanceTable)
    .set({ status: req.body.status, remarks: req.body.remarks ?? existing.remarks, updatedAt: new Date() })
    .where(eq(attendanceTable.id, id))
    .returning();

  // Join student info for response
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, updated.studentId)).limit(1);
  res.json({
    ...updated,
    studentName: student.fullName,
    rollNumber: student.rollNumber,
    department: student.department,
    semester: student.semester,
    section: student.section,
  });
});

/**
 * GET /api/attendance
 * List attendance records with optional filters
 */
router.get("/attendance", async (req, res) => {
  const { department, semester, section, date, studentId, startDate, endDate, status } = req.query as Record<string, string>;

  let query = db
    .select({
      id: attendanceTable.id,
      studentId: attendanceTable.studentId,
      studentName: studentsTable.fullName,
      rollNumber: studentsTable.rollNumber,
      department: studentsTable.department,
      semester: studentsTable.semester,
      section: studentsTable.section,
      date: attendanceTable.date,
      status: attendanceTable.status,
      remarks: attendanceTable.remarks,
      createdAt: attendanceTable.createdAt,
    })
    .from(attendanceTable)
    .innerJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id));

  const conditions: any[] = [];
  if (date) conditions.push(eq(attendanceTable.date, date));
  if (startDate) conditions.push(gte(attendanceTable.date, startDate));
  if (endDate) conditions.push(lte(attendanceTable.date, endDate));
  if (status) conditions.push(eq(attendanceTable.status, status));
  if (studentId) conditions.push(eq(attendanceTable.studentId, parseInt(studentId)));
  if (department) conditions.push(eq(studentsTable.department, department));
  if (semester) conditions.push(eq(studentsTable.semester, semester));
  if (section) conditions.push(eq(studentsTable.section, section));

  const records = await (conditions.length > 0
    ? query.where(and(...conditions))
    : query
  ).orderBy(sql`${attendanceTable.date} DESC, ${studentsTable.rollNumber} ASC`);

  res.json(records);
});

export default router;
