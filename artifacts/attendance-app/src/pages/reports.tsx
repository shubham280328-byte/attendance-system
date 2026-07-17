import { useState } from "react";
import { useGetReport } from "@workspace/api-client-react";
import { GetReportType } from "@workspace/api-client-react/src/generated/api.schemas";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, FileText } from "lucide-react";
import { format, parseISO } from "date-fns";

const DEPARTMENTS = ["Computer Science", "Mechanical Engineering", "Electrical Engineering", "Business Administration"];

export default function Reports() {
  const [type, setType] = useState<GetReportType>("weekly");
  const [department, setDepartment] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [shouldFetch, setShouldFetch] = useState(false);

  const params: any = { type };
  if (department && department !== "all") params.department = department;
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const { data: report, isLoading, isFetching } = useGetReport(params, { 
    query: { enabled: shouldFetch } 
  });

  const handleGenerate = () => {
    setShouldFetch(true);
  };

  const handleExport = () => {
    const searchParams = new URLSearchParams();
    searchParams.append("type", type);
    if (department && department !== "all") searchParams.append("department", department);
    if (startDate) searchParams.append("startDate", startDate);
    if (endDate) searchParams.append("endDate", endDate);
    
    window.location.href = `/api/reports/export?${searchParams.toString()}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Reports & Analytics</h2>
          <p className="text-muted-foreground">Generate and export comprehensive attendance data.</p>
        </div>
        {report && (
          <Button onClick={handleExport} variant="outline" className="gap-2 bg-background">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        )}
      </div>

      <Card className="border-primary/10">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">Report Type</label>
              <Select value={type} onValueChange={(val) => { setType(val as GetReportType); setShouldFetch(false); }}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="semester">Semester</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Department (Optional)</label>
              <Select value={department} onValueChange={(val) => { setDepartment(val); setShouldFetch(false); }}>
                <SelectTrigger><SelectValue placeholder="All" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date (Optional)</label>
              <Input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); setShouldFetch(false); }} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">End Date (Optional)</label>
              <Input type="date" value={endDate} onChange={e => { setEndDate(e.target.value); setShouldFetch(false); }} />
            </div>
            <Button onClick={handleGenerate} className="w-full bg-primary" disabled={isFetching}>
              {isFetching ? "Generating..." : "Generate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading || isFetching ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
            <p>Compiling report data...</p>
          </CardContent>
        </Card>
      ) : report ? (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="bg-primary text-primary-foreground border-none">
              <CardContent className="pt-6">
                <div className="text-3xl font-bold mb-1">{report.summary.avgPercentage.toFixed(1)}%</div>
                <div className="text-sm opacity-80 font-medium">Avg. Attendance Rate</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-3xl font-bold mb-1">{report.summary.totalStudents}</div>
                <div className="text-sm text-muted-foreground font-medium">Total Students</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-3xl font-bold mb-1">{report.summary.totalDays}</div>
                <div className="text-sm text-muted-foreground font-medium">Working Days</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="text-emerald-600 font-medium">Present</span>
                  <span>{report.summary.totalPresent}</span>
                </div>
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="text-destructive font-medium">Absent</span>
                  <span>{report.summary.totalAbsent}</span>
                </div>
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="text-amber-600 font-medium">Late</span>
                  <span>{report.summary.totalLate}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-indigo-600 font-medium">Leave</span>
                  <span>{report.summary.totalLeave}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Detailed Records</CardTitle>
              <CardDescription>
                {report.startDate && report.endDate 
                  ? `From ${format(parseISO(report.startDate), 'MMM d, yyyy')} to ${format(parseISO(report.endDate), 'MMM d, yyyy')}`
                  : `Showing all records for ${type} report`}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="pl-6">Student</TableHead>
                    <TableHead>Dept / Class</TableHead>
                    <TableHead className="text-right">Present</TableHead>
                    <TableHead className="text-right">Absent</TableHead>
                    <TableHead className="text-right">Late</TableHead>
                    <TableHead className="text-right">Leave</TableHead>
                    <TableHead className="text-right pr-6">Attendance %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                        No attendance data recorded for this period.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.rows.map((row) => (
                      <TableRow key={row.studentId}>
                        <TableCell className="pl-6">
                          <div className="font-medium text-primary">{row.fullName}</div>
                          <div className="text-xs text-muted-foreground font-mono">{row.rollNumber}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{row.department}</div>
                          <div className="text-xs text-muted-foreground">Sem {row.semester}-{row.section}</div>
                        </TableCell>
                        <TableCell className="text-right">{row.present}</TableCell>
                        <TableCell className="text-right">{row.absent}</TableCell>
                        <TableCell className="text-right">{row.late}</TableCell>
                        <TableCell className="text-right">{row.leave}</TableCell>
                        <TableCell className="text-right pr-6 font-bold">
                          <span className={
                            row.percentage >= 80 ? "text-emerald-600" :
                            row.percentage >= 60 ? "text-amber-600" : "text-destructive"
                          }>
                            {row.percentage.toFixed(1)}%
                          </span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ) : !shouldFetch ? (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-1">No Report Generated</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Select your filters above and click Generate to compile an attendance report.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}