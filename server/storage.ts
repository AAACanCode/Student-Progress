import { 
  type User, 
  type InsertUser, 
  type Student, 
  type InsertStudent,
  type Assignment,
  type InsertAssignment,
  type StudentAssignment,
  type InsertStudentAssignment
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Students
  getAllStudents(): Promise<Student[]>;
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined>;
  deleteStudent(id: string): Promise<boolean>;
  
  // Assignments
  getAllAssignments(): Promise<Assignment[]>;
  getAssignment(id: string): Promise<Assignment | undefined>;
  createAssignment(assignment: InsertAssignment): Promise<Assignment>;
  updateAssignment(id: string, assignment: Partial<InsertAssignment>): Promise<Assignment | undefined>;
  deleteAssignment(id: string): Promise<boolean>;
  
  // Student Assignments
  getAllStudentAssignments(): Promise<StudentAssignment[]>;
  getStudentAssignment(studentId: string, assignmentId: string): Promise<StudentAssignment | undefined>;
  getStudentAssignmentsByStudent(studentId: string): Promise<StudentAssignment[]>;
  getStudentAssignmentsByAssignment(assignmentId: string): Promise<StudentAssignment[]>;
  upsertStudentAssignment(data: InsertStudentAssignment): Promise<StudentAssignment>;
  deleteStudentAssignmentsByStudent(studentId: string): Promise<void>;
  deleteStudentAssignmentsByAssignment(assignmentId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private students: Map<string, Student>;
  private assignments: Map<string, Assignment>;
  private studentAssignments: Map<string, StudentAssignment>;

  constructor() {
    this.users = new Map();
    this.students = new Map();
    this.assignments = new Map();
    this.studentAssignments = new Map();
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Students
  async getAllStudents(): Promise<Student[]> {
    return Array.from(this.students.values());
  }

  async getStudent(id: string): Promise<Student | undefined> {
    return this.students.get(id);
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const id = randomUUID();
    const student: Student = { ...insertStudent, id };
    this.students.set(id, student);
    return student;
  }

  async updateStudent(id: string, data: Partial<InsertStudent>): Promise<Student | undefined> {
    const existing = this.students.get(id);
    if (!existing) return undefined;
    const updated: Student = { ...existing, ...data };
    this.students.set(id, updated);
    return updated;
  }

  async deleteStudent(id: string): Promise<boolean> {
    return this.students.delete(id);
  }

  // Assignments
  async getAllAssignments(): Promise<Assignment[]> {
    return Array.from(this.assignments.values());
  }

  async getAssignment(id: string): Promise<Assignment | undefined> {
    return this.assignments.get(id);
  }

  async createAssignment(insertAssignment: InsertAssignment): Promise<Assignment> {
    const id = randomUUID();
    const assignment: Assignment = { 
      ...insertAssignment, 
      id,
      maxPoints: insertAssignment.maxPoints ?? 100
    };
    this.assignments.set(id, assignment);
    return assignment;
  }

  async updateAssignment(id: string, data: Partial<InsertAssignment>): Promise<Assignment | undefined> {
    const existing = this.assignments.get(id);
    if (!existing) return undefined;
    const updated: Assignment = { ...existing, ...data };
    this.assignments.set(id, updated);
    return updated;
  }

  async deleteAssignment(id: string): Promise<boolean> {
    return this.assignments.delete(id);
  }

  // Student Assignments
  async getAllStudentAssignments(): Promise<StudentAssignment[]> {
    return Array.from(this.studentAssignments.values());
  }

  async getStudentAssignment(studentId: string, assignmentId: string): Promise<StudentAssignment | undefined> {
    const key = `${studentId}-${assignmentId}`;
    return this.studentAssignments.get(key);
  }

  async getStudentAssignmentsByStudent(studentId: string): Promise<StudentAssignment[]> {
    return Array.from(this.studentAssignments.values()).filter(
      sa => sa.studentId === studentId
    );
  }

  async getStudentAssignmentsByAssignment(assignmentId: string): Promise<StudentAssignment[]> {
    return Array.from(this.studentAssignments.values()).filter(
      sa => sa.assignmentId === assignmentId
    );
  }

  async upsertStudentAssignment(data: InsertStudentAssignment): Promise<StudentAssignment> {
    const key = `${data.studentId}-${data.assignmentId}`;
    const existing = this.studentAssignments.get(key);
    
    if (existing) {
      const updated: StudentAssignment = { 
        ...existing, 
        ...data,
        submittedAt: data.status === "submitted" || data.status === "graded" 
          ? existing.submittedAt || new Date().toISOString() 
          : existing.submittedAt
      };
      this.studentAssignments.set(key, updated);
      return updated;
    }
    
    const id = randomUUID();
    const studentAssignment: StudentAssignment = { 
      ...data, 
      id,
      status: data.status || "pending",
      grade: data.grade ?? null,
      submittedAt: data.status === "submitted" || data.status === "graded" 
        ? new Date().toISOString() 
        : null,
      feedback: data.feedback ?? null
    };
    this.studentAssignments.set(key, studentAssignment);
    return studentAssignment;
  }

  async deleteStudentAssignmentsByStudent(studentId: string): Promise<void> {
    for (const [key, sa] of this.studentAssignments.entries()) {
      if (sa.studentId === studentId) {
        this.studentAssignments.delete(key);
      }
    }
  }

  async deleteStudentAssignmentsByAssignment(assignmentId: string): Promise<void> {
    for (const [key, sa] of this.studentAssignments.entries()) {
      if (sa.assignmentId === assignmentId) {
        this.studentAssignments.delete(key);
      }
    }
  }
}

export const storage = new MemStorage();
