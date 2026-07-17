import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, studentsTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays } from "date-fns";

const router = Router();

function getDateRange(type: string, startDate?: string, endDate?: string): [string, string] {
  const today = new Date();
  if (startDate && endDate) return [startDate, endDate];
  switch (type) {
    case "daily":
      return [format(today, "yyyy-MM-dd"), format(today, "yyyy-MM-dd")];
    case "weekly":
      return [format(startOfWeek(today), "yyyy-MM-dd"), format(endOfWeek(today), "yyyy-MM-dd")];
    case "monthly":
      return [format(startOfMonth(today), "yyyy-MM-dd"), format(endOfMonth(today), "yyyy-MM-dd")];
    case "semester":
      return [format(subDays(today, 90), "yyyy-MM-dd"), format(today, "yyyy-MM-dd")];
    case "yearly":
      return [format(startOfYear(today), "yyyy-MM-dd"), format(endOfYear(today), "yyyy-MM-dd")];
    default:
      return [format(today, "yyyy-MM-dd"), format(today, "yyyy-MM-dd")];
  }
}

async function buildReportRows(params: {
  startDate: string;
  endDate: string;
  department?: string;
  semester?: string;
  section?: string;
}) {
  const { startDate, endDate, department, semester, section } = params;

  const studentConditions: any[] = [];
  if (department) studentConditions.push(eq(studentsTable.department, department));
  if (semester) studentConditions.push(eq(studentsTable.semester, semester));
  if (section) studentConditions.push(eq(studentsTable.section, section));

  const students = await db
    .select()
    .from(studentsTable)
    .where(studentConditions.length > 0 ? and(...studentConditions) : undefined)
    .orderBy(studentsTable.rollNumber);

  if (students.length === 0) return [];

  const rows = await db
    .select({
      studentId: attendanceTable.studentId,
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(
      and(
        gte(attendanceTable.date, startDate),
        lte(attendanceTable.date, endDate),
      ),
    )
    .groupBy(attendanceTable.studentId, attendanceTable.status);

  // Build a map: studentId -> { present, absent, late, leave }
  const statsMap = new Map<number, { present: number; absent: number; late: number; leave: number }>();
  for (const row of rows) {
    if (!statsMap.has(row.studentId)) {
      statsMap.set(row.studentId, { present: 0, absent: 0, late: 0, leave: 0 });
    }
    const s = statsMap.get(row.studentId)!;
    if (row.status in s) (s as any)[row.status] = row.count;
  }

  return students.map((s) => {
    const stats = statsMap.get(s.id) ?? { present: 0, absent: 0, late: 0, leave: 0 };
    const totalDays = stats.present + stats.absent + stats.late + stats.leave;
    const percentage = totalDays > 0 ? Math.round((stats.present / totalDays) * 10000) / 100 : 0;
    return {
      studentId: s.id,
      fullName: s.fullName,
      rollNumber: s.rollNumber,
      department: s.department,
      semester: s.semester,
      section: s.section,
      present: stats.present,
      absent: stats.absent,
      late: stats.late,
      leave: stats.leave,
      totalDays,
      percentage,
    };
  });
}

/**
 * GET /api/reports
 * Return structured report data
 */
router.get("/reports", async (req, res) => {
  const { type, department, semester, section, startDate, endDate } = req.query as Record<string, string>;
  if (!type) {
    res.status(400).json({ error: "type is required" });
    return;
  }

  const [start, end] = getDateRange(type, startDate, endDate);
  const reportRows = await buildReportRows({ startDate: start, endDate: end, department, semester, section });

  const summary = reportRows.reduce(
    (acc, r) => {
      acc.totalPresent += r.present;
      acc.totalAbsent += r.absent;
      acc.totalLate += r.late;
      acc.totalLeave += r.leave;
      return acc;
    },
    { totalPresent: 0, totalAbsent: 0, totalLate: 0, totalLeave: 0 },
  );

  const totalDays = reportRows.reduce((acc, r) => acc + r.totalDays, 0);
  const avgPercentage =
    reportRows.length > 0
      ? Math.round((reportRows.reduce((acc, r) => acc + r.percentage, 0) / reportRows.length) * 100) / 100
      : 0;

  res.json({
    type,
    startDate: start,
    endDate: end,
    summary: {
      totalStudents: reportRows.length,
      totalDays,
      avgPercentage,
      ...summary,
    },
    rows: reportRows,
  });
});

/**
 * GET /api/reports/export
 * Export report as CSV
 */
router.get("/reports/export", async (req, res) => {
  const { type, department, semester, section, startDate, endDate } = req.query as Record<string, string>;
  if (!type) {
    res.status(400).json({ error: "type is required" });
    return;
  }

  const [start, end] = getDateRange(type, startDate, endDate);
  const rows = await buildReportRows({ startDate: start, endDate: end, department, semester, section });

  const header = ["Roll Number", "Full Name", "Department", "Semester", "Section", "Present", "Absent", "Late", "Leave", "Total Days", "Attendance %"];
  const csvRows = rows.map((r) =>
    [r.rollNumber, r.fullName, r.department, r.semester, r.section, r.present, r.absent, r.late, r.leave, r.totalDays, r.percentage.toFixed(2)].join(","),
  );

  const csv = [
    `Smart Attendance Management System`,
    `Report Type: ${type} | Period: ${start} to ${end}`,
    `Generated: ${format(new Date(), "yyyy-MM-dd HH:mm:ss")}`,
    "",
    header.join(","),
    ...csvRows,
  ].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="attendance-report-${type}-${start}.csv"`);
  res.send(csv);
});

export default router;
