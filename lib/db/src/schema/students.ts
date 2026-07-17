import { pgTable, serial, text, integer, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  studentId: text("student_id").notNull().unique(),
  rollNumber: text("roll_number").notNull().unique(),
  registrationNumber: text("registration_number").notNull().unique(),
  fullName: text("full_name").notNull(),
  fatherName: text("father_name").notNull(),
  department: text("department").notNull(),
  semester: text("semester").notNull(),
  section: text("section").notNull(),
  gender: text("gender").notNull(), // male | female | other
  dateOfBirth: date("date_of_birth", { mode: "string" }).notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  admissionYear: integer("admission_year").notNull(),
  profilePhoto: text("profile_photo"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
