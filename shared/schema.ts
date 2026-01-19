import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email"),
  grade: text("grade").notNull(),
  notes: text("notes"),
});

export const insertStudentSchema = createInsertSchema(students).omit({ id: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;

export const assignments = pgTable("assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  subject: text("subject").notNull(),
  dueDate: text("due_date").notNull(),
  maxPoints: integer("max_points").notNull().default(100),
});

export const insertAssignmentSchema = createInsertSchema(assignments).omit({ id: true });
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof assignments.$inferSelect;

export const studentAssignments = pgTable("student_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull(),
  assignmentId: varchar("assignment_id").notNull(),
  status: text("status").notNull().default("pending"),
  grade: integer("grade"),
  submittedAt: text("submitted_at"),
  feedback: text("feedback"),
});

export const insertStudentAssignmentSchema = createInsertSchema(studentAssignments).omit({ id: true });
export type InsertStudentAssignment = z.infer<typeof insertStudentAssignmentSchema>;
export type StudentAssignment = typeof studentAssignments.$inferSelect;

export type StudentWithProgress = Student & {
  totalAssignments: number;
  completedAssignments: number;
  averageGrade: number | null;
};

export type AssignmentWithStatus = Assignment & {
  totalStudents: number;
  submittedCount: number;
  gradedCount: number;
};
