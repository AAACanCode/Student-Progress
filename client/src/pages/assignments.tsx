import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Plus, 
  Search, 
  ClipboardList,
  Calendar,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
  CheckCircle2,
  Clock
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Assignment, Student, StudentAssignment, InsertAssignment } from "@shared/schema";
import { insertAssignmentSchema } from "@shared/schema";
import { format, parseISO, isAfter, isBefore } from "date-fns";

const assignmentFormSchema = insertAssignmentSchema.extend({
  title: z.string().min(2, "Title must be at least 2 characters"),
  subject: z.string().min(1, "Please select a subject"),
  dueDate: z.string().min(1, "Please select a due date"),
  maxPoints: z.coerce.number().min(1, "Points must be at least 1").max(1000, "Points must be less than 1000"),
});

type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

const subjects = [
  "Mathematics", "English", "Science", "History", "Geography",
  "Art", "Music", "Physical Education", "Computer Science", "Foreign Language", "Other"
];

function AssignmentCard({ 
  assignment, 
  submittedCount, 
  gradedCount,
  totalStudents,
  onEdit,
  onDelete
}: { 
  assignment: Assignment;
  submittedCount: number;
  gradedCount: number;
  totalStudents: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const now = new Date();
  const dueDate = parseISO(assignment.dueDate);
  const isPastDue = isBefore(dueDate, now);
  const isUpcoming = isAfter(dueDate, now);
  
  const progress = totalStudents > 0 ? ((submittedCount + gradedCount) / totalStudents) * 100 : 0;
  
  const subjectColors: Record<string, string> = {
    "Mathematics": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    "English": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    "Science": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    "History": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    "Geography": "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
    "Art": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
    "Music": "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
    "Physical Education": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    "Computer Science": "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
    "Foreign Language": "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
    "Other": "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
  };

  return (
    <Card className="hover-elevate transition-all duration-200">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <Badge className={subjectColors[assignment.subject] || subjectColors["Other"]}>
                {assignment.subject}
              </Badge>
              {isPastDue && gradedCount < totalStudents && (
                <Badge variant="destructive">Past Due</Badge>
              )}
              {gradedCount === totalStudents && totalStudents > 0 && (
                <Badge variant="default" className="bg-green-600">Complete</Badge>
              )}
            </div>
            <h3 className="font-semibold text-lg truncate" data-testid={`text-assignment-${assignment.id}`}>
              {assignment.title}
            </h3>
            {assignment.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {assignment.description}
              </p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" data-testid={`button-assignment-menu-${assignment.id}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit} data-testid={`button-edit-assignment-${assignment.id}`}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={onDelete} 
                className="text-destructive"
                data-testid={`button-delete-assignment-${assignment.id}`}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{format(dueDate, "MMM d, yyyy")}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{assignment.maxPoints} pts</span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Completion</span>
            <span className="text-sm font-medium">{submittedCount + gradedCount}/{totalStudents} students</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="flex items-center gap-4 mt-4 text-sm">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{submittedCount} submitted</span>
          </div>
          <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>{gradedCount} graded</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AssignmentCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-6 w-48 mb-2" />
        <Skeleton className="h-4 w-full" />
        <div className="flex gap-4 mt-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="mt-4 pt-4 border-t">
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function Assignments() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const { toast } = useToast();

  const { data: assignments, isLoading: assignmentsLoading } = useQuery<Assignment[]>({
    queryKey: ["/api/assignments"],
  });

  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: studentAssignments } = useQuery<StudentAssignment[]>({
    queryKey: ["/api/student-assignments"],
  });

  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      title: "",
      description: "",
      subject: "",
      dueDate: "",
      maxPoints: 100,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertAssignment) => apiRequest("POST", "/api/assignments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student-assignments"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Assignment created",
        description: "The assignment has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create assignment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: string } & InsertAssignment) => 
      apiRequest("PATCH", `/api/assignments/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      setEditingAssignment(null);
      form.reset();
      toast({
        title: "Assignment updated",
        description: "The assignment has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update assignment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/assignments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student-assignments"] });
      toast({
        title: "Assignment deleted",
        description: "The assignment has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete assignment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AssignmentFormValues) => {
    const submitData = {
      ...data,
      description: data.description || null,
    };
    
    if (editingAssignment) {
      updateMutation.mutate({ id: editingAssignment.id, ...submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleEdit = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    form.reset({
      title: assignment.title,
      description: assignment.description || "",
      subject: assignment.subject,
      dueDate: assignment.dueDate,
      maxPoints: assignment.maxPoints,
    });
  };

  const filteredAssignments = assignments?.filter(assignment =>
    assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    assignment.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getAssignmentStats = (assignmentId: string) => {
    const sas = studentAssignments?.filter(sa => sa.assignmentId === assignmentId) || [];
    const submitted = sas.filter(sa => sa.status === "submitted").length;
    const graded = sas.filter(sa => sa.status === "graded").length;
    return { submittedCount: submitted, gradedCount: graded, totalStudents: students?.length || 0 };
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Assignments</h1>
          <p className="text-muted-foreground">Create and manage homework assignments for your class.</p>
        </div>
        <Dialog open={isAddDialogOpen || !!editingAssignment} onOpenChange={(open) => {
          if (!open) {
            setIsAddDialogOpen(false);
            setEditingAssignment(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-assignment">
              <Plus className="h-4 w-4 mr-2" />
              Create Assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingAssignment ? "Edit Assignment" : "Create New Assignment"}</DialogTitle>
              <DialogDescription>
                {editingAssignment ? "Update the assignment details." : "Fill in the details for your new assignment."}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Chapter 5 Review" {...field} data-testid="input-assignment-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-assignment-subject">
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subjects.map(subject => (
                            <SelectItem key={subject} value={subject} data-testid={`option-subject-${subject}`}>
                              {subject}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-assignment-duedate" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="maxPoints"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Points</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min={1} 
                            max={1000} 
                            {...field} 
                            data-testid="input-assignment-points"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Assignment instructions..."
                          {...field}
                          value={field.value || ""}
                          data-testid="input-assignment-description"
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
                    data-testid="button-submit-assignment"
                  >
                    {createMutation.isPending || updateMutation.isPending ? "Saving..." : (editingAssignment ? "Update Assignment" : "Create Assignment")}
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
          placeholder="Search assignments..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-search-assignments"
        />
      </div>

      {assignmentsLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <AssignmentCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredAssignments && filteredAssignments.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssignments.map(assignment => {
            const stats = getAssignmentStats(assignment.id);
            return (
              <AssignmentCard
                key={assignment.id}
                assignment={assignment}
                submittedCount={stats.submittedCount}
                gradedCount={stats.gradedCount}
                totalStudents={stats.totalStudents}
                onEdit={() => handleEdit(assignment)}
                onDelete={() => deleteMutation.mutate(assignment.id)}
              />
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <ClipboardList className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchQuery ? "No assignments found" : "No assignments yet"}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery 
                ? "Try adjusting your search terms."
                : "Get started by creating your first homework assignment."}
            </p>
            {!searchQuery && (
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-create-first-assignment">
                <Plus className="h-4 w-4 mr-2" />
                Create Assignment
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
