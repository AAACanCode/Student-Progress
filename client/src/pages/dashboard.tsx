import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Users, 
  ClipboardList, 
  TrendingUp, 
  Clock,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  BookOpen
} from "lucide-react";
import type { Student, Assignment, StudentAssignment } from "@shared/schema";
import { format, parseISO, isAfter, isBefore, addDays } from "date-fns";

function StatCard({ 
  title, 
  value, 
  description, 
  icon: Icon, 
  trend,
  loading 
}: { 
  title: string; 
  value: string | number; 
  description: string;
  icon: React.ElementType;
  trend?: string;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-8 rounded-md" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16 mb-1" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {description}
          {trend && <span className="text-green-600 dark:text-green-400 ml-1">{trend}</span>}
        </p>
      </CardContent>
    </Card>
  );
}

function UpcomingAssignment({ assignment, daysUntilDue }: { assignment: Assignment; daysUntilDue: number }) {
  const urgencyColor = daysUntilDue <= 1 
    ? "bg-destructive/10 text-destructive" 
    : daysUntilDue <= 3 
    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
    : "bg-primary/10 text-primary";

  return (
    <div className="flex items-center justify-between py-3 border-b last:border-b-0">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-md ${urgencyColor}`}>
          <ClipboardList className="h-5 w-5" />
        </div>
        <div>
          <p className="font-medium text-sm">{assignment.title}</p>
          <p className="text-xs text-muted-foreground">{assignment.subject}</p>
        </div>
      </div>
      <div className="text-right">
        <Badge variant={daysUntilDue <= 1 ? "destructive" : daysUntilDue <= 3 ? "secondary" : "outline"}>
          {daysUntilDue === 0 ? "Due today" : daysUntilDue === 1 ? "Due tomorrow" : `${daysUntilDue} days`}
        </Badge>
        <p className="text-xs text-muted-foreground mt-1">
          {format(parseISO(assignment.dueDate), "MMM d")}
        </p>
      </div>
    </div>
  );
}

function StudentProgressItem({ 
  student, 
  completedCount, 
  totalCount 
}: { 
  student: Student; 
  completedCount: number; 
  totalCount: number; 
}) {
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  
  return (
    <div className="flex items-center gap-4 py-3 border-b last:border-b-0">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm">
        {student.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="font-medium text-sm truncate">{student.name}</p>
          <span className="text-xs text-muted-foreground ml-2">
            {completedCount}/{totalCount}
          </span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: students, isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: assignments, isLoading: assignmentsLoading } = useQuery<Assignment[]>({
    queryKey: ["/api/assignments"],
  });

  const { data: studentAssignments, isLoading: saLoading } = useQuery<StudentAssignment[]>({
    queryKey: ["/api/student-assignments"],
  });

  const isLoading = studentsLoading || assignmentsLoading || saLoading;

  const now = new Date();
  const upcomingAssignments = assignments
    ?.filter(a => isAfter(parseISO(a.dueDate), now))
    ?.sort((a, b) => parseISO(a.dueDate).getTime() - parseISO(b.dueDate).getTime())
    ?.slice(0, 5) || [];

  const completedCount = studentAssignments?.filter(sa => sa.status === "graded").length || 0;
  const pendingCount = studentAssignments?.filter(sa => sa.status === "pending").length || 0;
  const submittedCount = studentAssignments?.filter(sa => sa.status === "submitted").length || 0;

  const avgProgress = students && students.length > 0 && studentAssignments && assignments
    ? Math.round((completedCount / (students.length * (assignments.length || 1))) * 100)
    : 0;

  const studentProgress = students?.map(student => {
    const studentSas = studentAssignments?.filter(sa => sa.studentId === student.id) || [];
    const completed = studentSas.filter(sa => sa.status === "graded" || sa.status === "submitted").length;
    return { student, completedCount: completed, totalCount: assignments?.length || 0 };
  }).sort((a, b) => b.completedCount - a.completedCount).slice(0, 5) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your class.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Students"
          value={students?.length || 0}
          description="Active in your class"
          icon={Users}
          loading={isLoading}
        />
        <StatCard
          title="Assignments"
          value={assignments?.length || 0}
          description="Total assignments created"
          icon={ClipboardList}
          loading={isLoading}
        />
        <StatCard
          title="Pending Review"
          value={submittedCount}
          description="Submissions to grade"
          icon={Clock}
          loading={isLoading}
        />
        <StatCard
          title="Class Progress"
          value={`${avgProgress}%`}
          description="Overall completion rate"
          icon={TrendingUp}
          loading={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                Upcoming Deadlines
              </CardTitle>
              <CardDescription>Assignments due soon</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/assignments" data-testid="link-view-all-assignments">
                View all
                <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-md" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-32 mb-2" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                ))}
              </div>
            ) : upcomingAssignments.length > 0 ? (
              <div>
                {upcomingAssignments.map(assignment => {
                  const daysUntilDue = Math.ceil(
                    (parseISO(assignment.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return (
                    <UpcomingAssignment 
                      key={assignment.id} 
                      assignment={assignment} 
                      daysUntilDue={daysUntilDue}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500 mb-3" />
                <p className="text-muted-foreground">No upcoming deadlines!</p>
                <Button variant="ghost" asChild className="mt-2">
                  <Link href="/assignments" data-testid="link-create-assignment">
                    Create an assignment
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                Student Progress
              </CardTitle>
              <CardDescription>Top performers this week</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/students" data-testid="link-view-all-students">
                View all
                <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-32 mb-2" />
                      <Skeleton className="h-2 w-full rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : studentProgress.length > 0 ? (
              <div>
                {studentProgress.map(({ student, completedCount, totalCount }) => (
                  <StudentProgressItem
                    key={student.id}
                    student={student}
                    completedCount={completedCount}
                    totalCount={totalCount}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Users className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">No students yet</p>
                <Button variant="ghost" asChild className="mt-2">
                  <Link href="/students" data-testid="link-add-student">
                    Add your first student
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
