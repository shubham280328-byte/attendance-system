import { useState } from "react";
import { useGetClassSession, useMarkAttendance } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { ClassSessionEntryStatus, AttendanceBatch } from "@workspace/api-client-react/src/generated/api.schemas";

// Hardcoded for the example since we don't have explicit hooks for just lists of these yet
const DEPARTMENTS = ["Computer Science", "Mechanical Engineering", "Electrical Engineering", "Business Administration"];
const SEMESTERS = ["1", "2", "3", "4", "5", "6", "7", "8"];
const SECTIONS = ["A", "B", "C"];

export default function Attendance() {
  const [department, setDepartment] = useState<string>("");
  const [semester, setSemester] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [date, setDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
  const [localAttendance, setLocalAttendance] = useState<Record<number, { status: ClassSessionEntryStatus, remarks: string }>>({});

  const isReady = !!department && !!semester && !!section && !!date;

  const { data: session, isLoading, isFetching } = useGetClassSession(
    { department, semester, section, date },
    { query: { enabled: isReady } }
  );

  const markMutation = useMarkAttendance();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Sync server data to local state when loaded
  import("react").then((React) => {
    React.useEffect(() => {
      if (session) {
        const initial: Record<number, { status: ClassSessionEntryStatus, remarks: string }> = {};
        session.forEach(student => {
          initial[student.studentId] = {
            status: student.status,
            remarks: student.remarks || ""
          };
        });
        setLocalAttendance(initial);
      }
    }, [session]);
  });

  const handleStatusChange = (studentId: number, status: ClassSessionEntryStatus) => {
    setLocalAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }));
  };

  const handleRemarksChange = (studentId: number, remarks: string) => {
    setLocalAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks }
    }));
  };

  const markAll = (status: Exclude<ClassSessionEntryStatus, 'unmarked'>) => {
    if (!session) return;
    const updated = { ...localAttendance };
    session.forEach(student => {
      updated[student.studentId] = { ...updated[student.studentId], status };
    });
    setLocalAttendance(updated);
  };

  const submitAttendance = () => {
    if (!isReady || !session) return;

    // Filter out unmarked
    const entries = Object.entries(localAttendance)
      .filter(([_, data]) => data.status !== 'unmarked')
      .map(([id, data]) => ({
        studentId: parseInt(id),
        status: data.status as Exclude<ClassSessionEntryStatus, 'unmarked'>,
        remarks: data.remarks || undefined
      }));

    if (entries.length === 0) {
      toast({ title: "No attendance to mark", description: "Please mark at least one student's attendance." });
      return;
    }

    const payload: AttendanceBatch = {
      department,
      semester,
      section,
      date,
      entries
    };

    markMutation.mutate(
      { data: payload },
      {
        onSuccess: () => {
          toast({ title: "Attendance saved successfully" });
          queryClient.invalidateQueries({ queryKey: ["/api/attendance"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
        },
        onError: (err: any) => {
          toast({ 
            variant: "destructive", 
            title: "Failed to save attendance",
            description: err.message
          });
        }
      }
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Mark Attendance</h2>
        <p className="text-muted-foreground">Select a class session to mark or update attendance.</p>
      </div>

      <Card className="border-primary/10 shadow-sm">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Department</label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger><SelectValue placeholder="Select dept" /></SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Semester</label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger><SelectValue placeholder="Select semester" /></SelectTrigger>
                <SelectContent>
                  {SEMESTERS.map(s => <SelectItem key={s} value={s}>Semester {s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Section</label>
              <Select value={section} onValueChange={setSection}>
                <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                <SelectContent>
                  {SECTIONS.map(s => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Date</label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {isReady && (
        <Card className="border-border shadow-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between bg-muted/30 border-b pb-4">
            <div>
              <CardTitle>Class Roster</CardTitle>
              <CardDescription>
                {session?.length || 0} students found
                {isFetching && " (Refreshing...)"}
              </CardDescription>
            </div>
            {session && session.length > 0 && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => markAll('present')} className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50">
                  Mark All Present
                </Button>
                <Button onClick={submitAttendance} disabled={markMutation.isPending} className="bg-primary">
                  {markMutation.isPending ? "Saving..." : "Save Attendance"}
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading roster...</div>
            ) : !session || session.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No students found for this class session.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px] pl-6">Roll No.</TableHead>
                    <TableHead>Student Name</TableHead>
                    <TableHead className="w-[320px]">Status</TableHead>
                    <TableHead className="pr-6">Remarks (Optional)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {session.map((student) => {
                    const localStatus = localAttendance[student.studentId]?.status || 'unmarked';
                    const localRemarks = localAttendance[student.studentId]?.remarks || '';
                    
                    return (
                      <TableRow key={student.studentId} className={localStatus !== 'unmarked' ? "bg-muted/10" : ""}>
                        <TableCell className="font-mono text-xs pl-6">{student.rollNumber}</TableCell>
                        <TableCell className="font-medium">{student.fullName}</TableCell>
                        <TableCell>
                          <div className="flex bg-muted/50 p-1 rounded-md w-fit">
                            <button
                              onClick={() => handleStatusChange(student.studentId, 'present')}
                              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                                localStatus === 'present' 
                                  ? 'bg-emerald-500 text-white shadow-sm' 
                                  : 'text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              onClick={() => handleStatusChange(student.studentId, 'absent')}
                              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                                localStatus === 'absent' 
                                  ? 'bg-destructive text-white shadow-sm' 
                                  : 'text-muted-foreground hover:text-destructive hover:bg-red-50'
                              }`}
                            >
                              Absent
                            </button>
                            <button
                              onClick={() => handleStatusChange(student.studentId, 'late')}
                              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                                localStatus === 'late' 
                                  ? 'bg-amber-500 text-white shadow-sm' 
                                  : 'text-muted-foreground hover:text-amber-600 hover:bg-amber-50'
                              }`}
                            >
                              Late
                            </button>
                            <button
                              onClick={() => handleStatusChange(student.studentId, 'leave')}
                              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                                localStatus === 'leave' 
                                  ? 'bg-indigo-500 text-white shadow-sm' 
                                  : 'text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50'
                              }`}
                            >
                              Leave
                            </button>
                          </div>
                        </TableCell>
                        <TableCell className="pr-6">
                          <Input 
                            placeholder="Add note..." 
                            className="h-8 text-sm"
                            value={localRemarks}
                            onChange={(e) => handleRemarksChange(student.studentId, e.target.value)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}