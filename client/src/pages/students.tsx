import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Plus, 
  Search, 
  Users, 
  ChevronRight,
  Mail,
  GraduationCap,
  MoreHorizontal,
  Pencil,
  Trash2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Student, Assignment, StudentAssignment, InsertStudent } from "@shared/schema";
import { insertStudentSchema } from "@shared/schema";

const studentFormSchema = insertStudentSchema.extend({
  name: z.string().min(2, "Name must be at least 2 characters"),
  grade: z.string().min(1, "Please select a grade"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
});

type StudentFormValues = z.infer<typeof studentFormSchema>;

const grades = [
  "Kindergarten", "1st Grade", "2nd Grade", "3rd Grade", "4th Grade",
  "5th Grade", "6th Grade", "7th Grade", "8th Grade", "9th Grade",
  "10th Grade", "11th Grade", "12th Grade"
];

function StudentCard({ 
  student, 
  completedCount, 
  totalCount,
  averageGrade,
  onEdit,
  onDelete
}: { 
  student: Student;
  completedCount: number;
  totalCount: number;
  averageGrade: number | null;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  
  return (
    <Card className="hover-elevate transition-all duration-200">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
              {student.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </div>
            <div>
              <Link href={`/students/${student.id}`}>
                <h3 
                  className="font-semibold hover:text-primary transition-colors cursor-pointer"
                  data-testid={`link-student-${student.id}`}
                >
                  {student.name}
                </h3>
              </Link>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <GraduationCap className="h-3 w-3" />
                <span>{student.grade}</span>
              </div>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" data-testid={`button-student-menu-${student.id}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit} data-testid={`button-edit-student-${student.id}`}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={onDelete} 
                className="text-destructive"
                data-testid={`button-delete-student-${student.id}`}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {student.email && (
          <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
            <Mail className="h-3 w-3" />
            <span className="truncate">{student.email}</span>
          </div>
        )}

        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Progress</span>
            <span className="text-sm font-medium">{completedCount}/{totalCount} completed</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="flex items-center justify-between mt-4">
          {averageGrade !== null ? (
            <Badge variant={averageGrade >= 70 ? "default" : "secondary"}>
              Avg: {averageGrade}%
            </Badge>
          ) : (
            <Badge variant="outline">No grades yet</Badge>
          )}
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/students/${student.id}`} data-testid={`button-view-student-${student.id}`}>
              View details
              <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function StudentCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div>
            <Skeleton className="h-5 w-32 mb-2" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <Skeleton className="h-3 w-40 mt-3" />
        <div className="mt-4 pt-4 border-t">
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
        <div className="flex justify-between mt-4">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-8 w-24" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function Students() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const { toast } = useToast();

  const { data: students, isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: assignments } = useQuery<Assignment[]>({
    queryKey: ["/api/assignments"],
  });

  const { data: studentAssignments } = useQuery<StudentAssignment[]>({
    queryKey: ["/api/student-assignments"],
  });

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema),
    defaultValues: {
      name: "",
      email: "",
      grade: "",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertStudent) => apiRequest("POST", "/api/students", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Student added",
        description: "The student has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add student. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: string } & InsertStudent) => 
      apiRequest("PATCH", `/api/students/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setEditingStudent(null);
      form.reset();
      toast({
        title: "Student updated",
        description: "The student has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update student. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/students/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student-assignments"] });
      toast({
        title: "Student deleted",
        description: "The student has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete student. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: StudentFormValues) => {
    const submitData = {
      ...data,
      email: data.email || null,
      notes: data.notes || null,
    };
    
    if (editingStudent) {
      updateMutation.mutate({ id: editingStudent.id, ...submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    form.reset({
      name: student.name,
      email: student.email || "",
      grade: student.grade,
      notes: student.notes || "",
    });
  };

  const filteredStudents = students?.filter(student =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.grade.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStudentStats = (studentId: string) => {
    const sas = studentAssignments?.filter(sa => sa.studentId === studentId) || [];
    const completed = sas.filter(sa => sa.status === "graded" || sa.status === "submitted").length;
    const graded = sas.filter(sa => sa.status === "graded" && sa.grade !== null);
    const avgGrade = graded.length > 0
      ? Math.round(graded.reduce((acc, sa) => acc + (sa.grade || 0), 0) / graded.length)
      : null;
    return { completedCount: completed, totalCount: assignments?.length || 0, averageGrade: avgGrade };
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-muted-foreground">Manage your class roster and track individual progress.</p>
        </div>
        <Dialog open={isAddDialogOpen || !!editingStudent} onOpenChange={(open) => {
          if (!open) {
            setIsAddDialogOpen(false);
            setEditingStudent(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-student">
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingStudent ? "Edit Student" : "Add New Student"}</DialogTitle>
              <DialogDescription>
                {editingStudent ? "Update the student's information." : "Enter the student's information to add them to your class."}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Smith" {...field} data-testid="input-student-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="grade"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Grade</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-student-grade">
                            <SelectValue placeholder="Select grade" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {grades.map(grade => (
                            <SelectItem key={grade} value={grade} data-testid={`option-grade-${grade}`}>
                              {grade}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="student@school.edu" 
                          {...field} 
                          data-testid="input-student-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any additional notes about this student..."
                          {...field}
                          value={field.value || ""}
                          data-testid="input-student-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-submit-student"
                  >
                    {createMutation.isPending || updateMutation.isPending ? "Saving..." : (editingStudent ? "Update Student" : "Add Student")}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search students..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-search-students"
        />
      </div>

      {studentsLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <StudentCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredStudents && filteredStudents.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredStudents.map(student => {
            const stats = getStudentStats(student.id);
            return (
              <StudentCard
                key={student.id}
                student={student}
                completedCount={stats.completedCount}
                totalCount={stats.totalCount}
                averageGrade={stats.averageGrade}
                onEdit={() => handleEdit(student)}
                onDelete={() => deleteMutation.mutate(student.id)}
              />
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Users className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchQuery ? "No students found" : "No students yet"}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery 
                ? "Try adjusting your search terms."
                : "Get started by adding your first student to the class."}
            </p>
            {!searchQuery && (
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-first-student">
                <Plus className="h-4 w-4 mr-2" />
                Add Student
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
