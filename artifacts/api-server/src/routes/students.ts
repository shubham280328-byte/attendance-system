import { Router } from "express";
import { db } from "@workspace/db";
import { studentsTable, attendanceTable } from "@workspace/db";
import { eq, and, sql, ilike, or } from "drizzle-orm";

const router = Router();

/**
 * GET /api/students
 * List students with optional search and filters
 */
router.get("/students", async (req, res) => {
  const { search, department, semester, section } = req.query as Record<string, string>;

  const conditions: any[] = [];
  if (search) {
    conditions.push(
      or(
        ilike(studentsTable.fullName, `%${search}%`),
        ilike(studentsTable.rollNumber, `%${search}%`),
        ilike(studentsTable.email, `%${search}%`),
      ),
    );
  }
  if (department) conditions.push(eq(studentsTable.department, department));
  if (semester) conditions.push(eq(studentsTable.semester, semester));
  if (section) conditions.push(eq(studentsTable.section, section));

  const students = await db
    .select()
    .from(studentsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(studentsTable.fullName);

  res.json(students);
});

/**
 * POST /api/students
 * Create a new student
 */
router.post("/students", async (req, res) => {
  const data = req.body;
  if (!data.rollNumber || !data.fullName || !data.department) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [created] = await db.insert(studentsTable).values(data).returning();
  res.status(201).json(created);
});

/**
 * GET /api/students/:id
 * Get student by ID with attendance statistics
 */
router.get("/students/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  // Calculate attendance stats
  const stats = await db
    .select({
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(eq(attendanceTable.studentId, id))
    .groupBy(attendanceTable.status);

  const totals = { present: 0, absent: 0, late: 0, leave: 0 };
  for (const row of stats) {
    if (row.status in totals) {
      (totals as any)[row.status] = row.count;
    }
  }
  const totalDays = totals.present + totals.absent + totals.late + totals.leave;
  const attendancePercentage =
    totalDays > 0 ? Math.round((totals.present / totalDays) * 10000) / 100 : 0;

  res.json({
    ...student,
    attendancePercentage,
    totalPresent: totals.present,
    totalAbsent: totals.absent,
    totalLate: totals.late,
    totalLeave: totals.leave,
    totalDays,
  });
});

/**
 * PUT /api/students/:id
 * Update a student's information
 */
router.put("/students/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [updated] = await db.update(studentsTable).set(req.body).where(eq(studentsTable.id, id)).returning();
  res.json(updated);
});

/**
 * DELETE /api/students/:id
 * Delete a student (cascades attendance records)
 */
router.delete("/students/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  await db.delete(studentsTable).where(eq(studentsTable.id, id));
  res.json({ message: "Student deleted" });
});

export default router;
