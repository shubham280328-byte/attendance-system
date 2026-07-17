import { useState } from "react";
import { useListAttendance } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from "date-fns";
import { Filter } from "lucide-react";
import { Link } from "wouter";

// Hardcoded for the example
const DEPARTMENTS = ["Computer Science", "Mechanical Engineering", "Electrical Engineering", "Business Administration"];
const SEMESTERS = ["1", "2", "3", "4", "5", "6", "7", "8"];
const SECTIONS = ["A", "B", "C"];

export default function AttendanceHistory() {
  const [department, setDepartment] = useState<string>("");
  const [semester, setSemester] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  const params: any = {};
  if (department && department !== "all") params.department = department;
  if (semester && semester !== "all") params.semester = semester;
  if (section && section !== "all") params.section = section;
  if (date) params.date = date;
  if (status && status !== "all") params.status = status;

  const { data: records, isLoading } = useListAttendance(params);

  const statusColors = {
    present: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    absent: "text-destructive bg-destructive/10 border-destructive/20",
    late: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    leave: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Attendance History</h2>
        <p className="text-muted-foreground">View and filter historical attendance records.</p>
      </div>

      <div className="bg-card border rounded-lg p-4 flex flex-wrap gap-4 items-end shadow-sm">
        <div className="flex items-center gap-2 text-muted-foreground font-medium text-sm w-full mb-1">
          <Filter className="w-4 h-4" /> Filters
        </div>
        
        <div className="space-y-1.5 flex-1 min-w-[150px]">
          <label className="text-xs font-medium">Department</label>
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-1.5 flex-1 min-w-[120px]">
          <label className="text-xs font-medium">Semester</label>
          <Select value={semester} onValueChange={setSemester}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Semesters</SelectItem>
              {SEMESTERS.map(s => <SelectItem key={s} value={s}>Semester {s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-1.5 w-24">
          <label className="text-xs font-medium">Section</label>
          <Select value={section} onValueChange={setSection}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {SECTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-1.5 flex-1 min-w-[150px]">
          <label className="text-xs font-medium">Date</label>
          <Input type="date" className="h-9" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        <div className="space-y-1.5 flex-1 min-w-[120px]">
          <label className="text-xs font-medium">Status</label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="present">Present</SelectItem>
              <SelectItem value="absent">Absent</SelectItem>
              <SelectItem value="late">Late</SelectItem>
              <SelectItem value="leave">Leave</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Date</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">Loading records...</TableCell>
              </TableRow>
            ) : !records || records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No records found matching your filters.</TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">
                    {format(parseISO(record.date), 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>
                    <Link href={`/students/${record.studentId}`} className="hover:underline text-primary">
                      {record.studentName}
                    </Link>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">{record.rollNumber}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{record.department}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Sem {record.semester} - Sec {record.section}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`capitalize ${statusColors[record.status as keyof typeof statusColors]}`}>
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate" title={record.remarks || ""}>
                    {record.remarks || "-"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}