import { Router } from "express";
import { db } from "@workspace/db";
import { studentsTable } from "@workspace/db";

const router = Router();

/**
 * GET /api/meta/departments
 * Returns distinct department names
 */
router.get("/meta/departments", async (_req, res) => {
  const rows = await db.selectDistinct({ department: studentsTable.department }).from(studentsTable).orderBy(studentsTable.department);
  res.json(rows.map((r) => r.department));
});

/**
 * GET /api/meta/semesters
 * Returns distinct semester values
 */
router.get("/meta/semesters", async (_req, res) => {
  const rows = await db.selectDistinct({ semester: studentsTable.semester }).from(studentsTable).orderBy(studentsTable.semester);
  res.json(rows.map((r) => r.semester));
});

/**
 * GET /api/meta/sections
 * Returns distinct section values
 */
router.get("/meta/sections", async (_req, res) => {
  const rows = await db.selectDistinct({ section: studentsTable.section }).from(studentsTable).orderBy(studentsTable.section);
  res.json(rows.map((r) => r.section));
});

export default router;
