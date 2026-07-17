import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, studentsTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { subDays, format } from "date-fns";

const router = Router();

/**
 * GET /api/dashboard/stats
 * Returns summary statistics for the dashboard
 */
router.get("/dashboard/stats", async (req, res) => {
  const today = format(new Date(), "yyyy-MM-dd");

  // Total students
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(studentsTable);

  // Total departments
  const deptRows = await db
    .selectDistinct({ department: studentsTable.department })
    .from(studentsTable);
  const totalDepartments = deptRows.length;

  // Today's attendance counts
  const todayCounts = await db
    .select({
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(eq(attendanceTable.date, today))
    .groupBy(attendanceTable.status);

  const counts = { present: 0, absent: 0, late: 0, leave: 0 };
  for (const row of todayCounts) {
    if (row.status in counts) (counts as any)[row.status] = row.count;
  }

  const totalMarked = counts.present + counts.absent + counts.late + counts.leave;
  const attendancePercentageToday =
    totalMarked > 0 ? Math.round((counts.present / totalMarked) * 10000) / 100 : 0;

  // 7-day trend (last 7 days including today)
  const trend = [];
  for (let i = 6; i >= 0; i--) {
    const d = format(subDays(new Date(), i), "yyyy-MM-dd");
    const dayRows = await db
      .select({
        status: attendanceTable.status,
        count: sql<number>`count(*)::int`,
      })
      .from(attendanceTable)
      .where(eq(attendanceTable.date, d))
      .groupBy(attendanceTable.status);

    const dayCounts = { present: 0, absent: 0, late: 0, leave: 0 };
    for (const row of dayRows) {
      if (row.status in dayCounts) (dayCounts as any)[row.status] = row.count;
    }
    const dayTotal = dayCounts.present + dayCounts.absent + dayCounts.late + dayCounts.leave;
    const pct = dayTotal > 0 ? Math.round((dayCounts.present / dayTotal) * 10000) / 100 : 0;
    trend.push({ date: d, percentage: pct });
  }

  res.json({
    totalStudents: total,
    presentToday: counts.present,
    absentToday: counts.absent,
    lateToday: counts.late,
    leaveToday: counts.leave,
    attendancePercentageToday,
    totalDepartments,
    attendanceTrend: trend,
  });
});

/**
 * GET /api/dashboard/recent-activity
 * Returns recent attendance records as activity items
 */
router.get("/dashboard/recent-activity", async (req, res) => {
  const limit = parseInt((req.query.limit as string) ?? "10") || 10;

  const records = await db
    .select({
      id: attendanceTable.id,
      studentName: studentsTable.fullName,
      rollNumber: studentsTable.rollNumber,
      department: studentsTable.department,
      status: attendanceTable.status,
      createdAt: attendanceTable.createdAt,
      date: attendanceTable.date,
    })
    .from(attendanceTable)
    .innerJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .orderBy(desc(attendanceTable.createdAt))
    .limit(limit);

  const items = records.map((r) => ({
    id: r.id,
    type: "attendance",
    description: `${r.studentName} marked ${r.status} on ${r.date}`,
    timestamp: r.createdAt,
    studentName: r.studentName,
    rollNumber: r.rollNumber,
    status: r.status,
    department: r.department,
  }));

  res.json(items);
});

/**
 * GET /api/dashboard/department-breakdown
 * Returns per-department attendance breakdown for today
 */
router.get("/dashboard/department-breakdown", async (req, res) => {
  const today = format(new Date(), "yyyy-MM-dd");

  const deptStudents = await db
    .select({
      department: studentsTable.department,
      total: sql<number>`count(*)::int`,
    })
    .from(studentsTable)
    .groupBy(studentsTable.department);

  const presentByDept = await db
    .select({
      department: studentsTable.department,
      present: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .innerJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .where(and(eq(attendanceTable.date, today), eq(attendanceTable.status, "present")))
    .groupBy(studentsTable.department);

  const presentMap = new Map(presentByDept.map((r) => [r.department, r.present]));

  const breakdown = deptStudents.map((d) => {
    const presentToday = presentMap.get(d.department) ?? 0;
    const percentage = d.total > 0 ? Math.round((presentToday / d.total) * 10000) / 100 : 0;
    return {
      department: d.department,
      totalStudents: d.total,
      presentToday,
      percentage,
    };
  });

  res.json(breakdown);
});

export default router;
