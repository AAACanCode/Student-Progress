import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ArrowLeft,
  Mail,
  GraduationCap,
  ClipboardList,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Star
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Student, Assignment, StudentAssignment } from "@shared/schema";
import { format, parseISO } from "date-fns";

function AssignmentRow({ 
  assignment, 
  studentAssignment,
  onUpdateStatus
}: { 
  assignment: Assignment;
  studentAssignment?: StudentAssignment;
  onUpdateStatus: (assignmentId: string, status: string, grade?: number, feedback?: string) => void;
}) {
  const [isGrading, setIsGrading] = useState(false);
  const [grade, setGrade] = useState(studentAssignment?.grade?.toString() || "");
  const [feedback, setFeedback] = useState(studentAssignment?.feedback || "");
  const [status, setStatus] = useState(studentAssignment?.status || "pending");

  const currentStatus = studentAssignment?.status || "pending";
  
  const statusColors: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    submitted: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    graded: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  };

  const statusIcons: Record<string, React.ReactNode> = {
    pending: <Clock className="h-3 w-3" />,
    submitted: <FileText className="h-3 w-3" />,
    graded: <CheckCircle2 className="h-3 w-3" />,
  };

  const handleSaveGrade = () => {
    onUpdateStatus(
      assignment.id, 
      status,
      status === "graded" ? parseInt(grade) : undefined,
      feedback || undefined
    );
    setIsGrading(false);
  };

  return (
    <>
      <div className="flex items-center justify-between py-4 border-b last:border-b-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-medium truncate">{assignment.title}</h4>
            <Badge className={statusColors[currentStatus]}>
              {statusIcons[currentStatus]}
              <span className="ml-1 capitalize">{currentStatus}</span>
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{assignment.subject}</span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Due {format(parseISO(assignment.dueDate), "MMM d")}
            </span>
            {studentAssignment?.grade !== null && studentAssignment?.grade !== undefined && (
              <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                <Star className="h-3 w-3" />
                {studentAssignment.grade}/{assignment.maxPoints}
              </span>
            )}
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setIsGrading(true)}
          data-testid={`button-grade-${assignment.id}`}
        >
          {currentStatus === "graded" ? "Update Grade" : "Grade"}
        </Button>
      </div>

      <Dialog open={isGrading} onOpenChange={setIsGrading}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grade Assignment</DialogTitle>
            <DialogDescription>
              Update the status and grade for "{assignment.title}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger data-testid="select-grade-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="graded">Graded</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {status === "graded" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Grade (out of {assignment.maxPoints})</label>
                <Input
                  type="number"
                  min={0}
                  max={assignment.maxPoints}
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="Enter grade"
                  data-testid="input-grade-value"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Feedback (optional)</label>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Add feedback for the student..."
                data-testid="input-grade-feedback"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsGrading(false)}>Cancel</Button>
            <Button onClick={handleSaveGrade} data-testid="button-save-grade">
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function StudentDetail() {
  const params = useParams<{ id: string }>();
  const { toast } = useToast();

  const { data: student, isLoading: studentLoading } = useQuery<Student>({
    queryKey: ["/api/students", params.id],
  });

  const { data: assignments, isLoading: assignmentsLoading } = useQuery<Assignment[]>({
    queryKey: ["/api/assignments"],
  });

  const { data: studentAssignments, isLoading: saLoading } = useQuery<StudentAssignment[]>({
    queryKey: ["/api/student-assignments"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: (data: { 
      studentId: string; 
      assignmentId: string; 
      status: string; 
      grade?: number; 
      feedback?: string; 
    }) => apiRequest("POST", "/api/student-assignments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student-assignments"] });
      toast({
        title: "Assignment updated",
        description: "The assignment status has been updated.",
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

  const isLoading = studentLoading || assignmentsLoading || saLoading;

  const studentSAs = studentAssignments?.filter(sa => sa.studentId === params.id) || [];
  const pendingCount = studentSAs.filter(sa => sa.status === "pending").length;
  const submittedCount = studentSAs.filter(sa => sa.status === "submitted").length;
  const gradedCount = studentSAs.filter(sa => sa.status === "graded").length;
  
  const gradedAssignments = studentSAs.filter(sa => sa.status === "graded" && sa.grade !== null);
  const averageGrade = gradedAssignments.length > 0
    ? Math.round(gradedAssignments.reduce((acc, sa) => {
        const assignment = assignments?.find(a => a.id === sa.assignmentId);
        if (!assignment || !sa.grade) return acc;
        return acc + (sa.grade / assignment.maxPoints) * 100;
      }, 0) / gradedAssignments.length)
    : null;

  const completionRate = assignments && assignments.length > 0
    ? Math.round(((submittedCount + gradedCount) / assignments.length) * 100)
    : 0;

  const handleUpdateStatus = (assignmentId: string, status: string, grade?: number, feedback?: string) => {
    updateStatusMutation.mutate({
      studentId: params.id!,
      assignmentId,
      status,
      grade,
      feedback,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-4 w-20 mb-2" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <AlertCircle className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Student not found</h3>
            <p className="text-muted-foreground mb-4">This student may have been deleted.</p>
            <Button asChild>
              <Link href="/students" data-testid="link-back-to-students">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Students
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/students" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-lg">
            {student.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{student.name}</h1>
            <div className="flex items-center gap-4 text-muted-foreground">
              <span className="flex items-center gap-1">
                <GraduationCap className="h-4 w-4" />
                {student.grade}
              </span>
              {student.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {student.email}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {student.notes && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">{student.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Completion Rate</span>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold mt-2">{completionRate}%</div>
            <Progress value={completionRate} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Average Grade</span>
              <Star className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold mt-2">
              {averageGrade !== null ? `${averageGrade}%` : "N/A"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Pending</span>
              <Clock className="h-4 w-4 text-gray-500" />
            </div>
            <div className="text-2xl font-bold mt-2">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Completed</span>
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </div>
            <div className="text-2xl font-bold mt-2">{submittedCount + gradedCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Assignments
          </CardTitle>
          <CardDescription>View and grade this student's assignments</CardDescription>
        </CardHeader>
        <CardContent>
          {assignments && assignments.length > 0 ? (
            <div>
              {assignments.map(assignment => {
                const sa = studentSAs.find(s => s.assignmentId === assignment.id);
                return (
                  <AssignmentRow
                    key={assignment.id}
                    assignment={assignment}
                    studentAssignment={sa}
                    onUpdateStatus={handleUpdateStatus}
                  />
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardList className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">No assignments created yet</p>
              <Button variant="ghost" asChild className="mt-2">
                <Link href="/assignments" data-testid="link-create-assignment">
                  Create an assignment
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
