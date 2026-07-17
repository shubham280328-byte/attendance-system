import { useParams, Link } from "wouter";
import { useGetStudent, useListAttendance } from "@workspace/api-client-react";
import { ArrowLeft, Edit, Mail, Phone, MapPin, Calendar, BookOpen, GraduationCap, CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from "date-fns";

export default function StudentDetail() {
  const { id } = useParams();
  const studentId = parseInt(id || "0");
  
  const { data: student, isLoading } = useGetStudent(studentId);
  const { data: attendanceHistory } = useListAttendance({ studentId });

  if (isLoading) return <div>Loading...</div>;
  if (!student) return <div>Student not found</div>;

  const initials = student.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  
  // Status colors mapped from tailwind config
  const statusColors = {
    present: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    absent: "text-destructive bg-destructive/10 border-destructive/20",
    late: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    leave: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/students" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-muted h-10 w-10">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h2 className="text-2xl font-bold tracking-tight">Student Profile</h2>
        </div>
        <Link href={`/students/${student.id}/edit`} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
          <Edit className="h-4 w-4" />
          Edit Profile
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1 border-primary/10 shadow-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4 border-2 border-primary/20">
                <AvatarImage src={student.profilePhoto || ""} alt={student.fullName} />
                <AvatarFallback className="text-2xl bg-primary/10 text-primary">{initials}</AvatarFallback>
              </Avatar>
              <h3 className="text-xl font-bold">{student.fullName}</h3>
              <p className="text-sm text-muted-foreground mb-4">{student.studentId}</p>
              
              <div className="flex flex-wrap justify-center gap-2 mb-6">
                <Badge variant="secondary" className="bg-secondary/50">{student.department}</Badge>
                <Badge variant="outline">Sem: {student.semester}</Badge>
                <Badge variant="outline">Sec: {student.section}</Badge>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="truncate">{student.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{student.phone}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{student.address}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>Born: {format(parseISO(student.dateOfBirth), 'MMM d, yyyy')}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Summary</CardTitle>
              <CardDescription>Overall performance for the current term</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-medium">Overall Attendance Rate</span>
                  <span className="text-2xl font-bold">{student.attendancePercentage?.toFixed(1) || 0}%</span>
                </div>
                <Progress 
                  value={student.attendancePercentage || 0} 
                  className="h-3 bg-secondary" 
                  indicatorClassName={
                    (student.attendancePercentage || 0) >= 80 ? "bg-emerald-500" : 
                    (student.attendancePercentage || 0) >= 60 ? "bg-amber-500" : "bg-destructive"
                  } 
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex flex-col p-3 rounded-lg bg-secondary/30">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                    <span className="text-xs font-medium">Present</span>
                  </div>
                  <span className="text-xl font-semibold">{student.totalPresent || 0}</span>
                </div>
                <div className="flex flex-col p-3 rounded-lg bg-secondary/30">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <XCircle className="h-4 w-4 text-destructive" />
                    <span className="text-xs font-medium">Absent</span>
                  </div>
                  <span className="text-xl font-semibold">{student.totalAbsent || 0}</span>
                </div>
                <div className="flex flex-col p-3 rounded-lg bg-secondary/30">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Clock className="h-4 w-4 text-amber-500" />
                    <span className="text-xs font-medium">Late</span>
                  </div>
                  <span className="text-xl font-semibold">{student.totalLate || 0}</span>
                </div>
                <div className="flex flex-col p-3 rounded-lg bg-secondary/30">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <AlertTriangle className="h-4 w-4 text-indigo-500" />
                    <span className="text-xs font-medium">Leave</span>
                  </div>
                  <span className="text-xl font-semibold">{student.totalLeave || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Attendance History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 border-y">
                    <TableHead className="pl-6">Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceHistory && attendanceHistory.length > 0 ? (
                    attendanceHistory.slice(0, 5).map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="pl-6">{format(parseISO(record.date), 'MMM d, yyyy')}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`capitalize ${statusColors[record.status as keyof typeof statusColors]}`}>
                            {record.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {record.remarks || "-"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center h-24 text-muted-foreground">
                        No recent attendance records
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              {attendanceHistory && attendanceHistory.length > 5 && (
                <div className="p-4 border-t text-center">
                  <Link href={`/attendance/history?studentId=${student.id}`} className="text-sm text-primary hover:underline font-medium">
                    View complete history
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}