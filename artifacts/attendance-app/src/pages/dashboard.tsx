import { AppShell } from "@/components/layout/Shell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { useGetDashboardStats, useGetRecentActivity, useGetDepartmentBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, UserCheck, UserX, Clock, LineChart as LineChartIcon } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format, parseISO } from "date-fns";

function StatCard({ title, value, description, icon: Icon, className }: { title: string; value: string | number; description?: string; icon: any; className?: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={`p-2 rounded-full ${className}`}>
          <Icon className="w-4 h-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activities } = useGetRecentActivity({ limit: 5 });
  const { data: deptBreakdown } = useGetDepartmentBreakdown();

  if (statsLoading) {
    return <div>Loading dashboard...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard Overview</h2>
        <p className="text-muted-foreground">Welcome back. Here's what's happening today.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Students" value={stats?.totalStudents || 0} icon={Users} className="bg-primary/10 text-primary" />
        <StatCard title="Present Today" value={stats?.presentToday || 0} icon={UserCheck} className="bg-emerald-500/10 text-emerald-500" />
        <StatCard title="Absent Today" value={stats?.absentToday || 0} icon={UserX} className="bg-destructive/10 text-destructive" />
        <StatCard title="Late Today" value={stats?.lateToday || 0} icon={Clock} className="bg-amber-500/10 text-amber-500" />
        <StatCard 
          title="Attendance Rate" 
          value={`${stats?.attendancePercentageToday?.toFixed(1) || 0}%`} 
          description="Daily average"
          icon={LineChartIcon} 
          className="bg-indigo-500/10 text-indigo-500" 
        />
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="md:col-span-4 lg:col-span-5">
          <CardHeader>
            <CardTitle>Attendance Trend</CardTitle>
            <CardDescription>7-day attendance percentage overview</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {stats?.attendanceTrend && stats.attendanceTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.attendanceTrend} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => format(parseISO(val), 'MMM d')} 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                    labelFormatter={(val) => format(parseISO(val as string), 'MMM d, yyyy')}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="percentage" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    dot={{ r: 4, fill: "hsl(var(--card))", strokeWidth: 2 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No trend data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-3 lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest attendance updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {activities?.length ? activities.map((activity) => (
                <div key={activity.id} className="flex gap-4">
                  <div className="relative mt-1 flex h-2 w-2">
                    <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                      activity.status === 'present' ? 'bg-emerald-400' :
                      activity.status === 'absent' ? 'bg-destructive' :
                      activity.status === 'late' ? 'bg-amber-400' : 'bg-indigo-400'
                    }`}></span>
                    <span className={`relative inline-flex h-2 w-2 rounded-full ${
                      activity.status === 'present' ? 'bg-emerald-500' :
                      activity.status === 'absent' ? 'bg-destructive' :
                      activity.status === 'late' ? 'bg-amber-500' : 'bg-indigo-500'
                    }`}></span>
                  </div>
                  <div className="flex flex-col">
                    <p className="text-sm font-medium leading-none">{activity.studentName}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Marked <span className="font-medium text-foreground capitalize">{activity.status}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(parseISO(activity.timestamp), 'h:mm a · MMM d')}
                    </p>
                  </div>
                </div>
              )) : (
                <div className="text-sm text-muted-foreground text-center py-4">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>Department Breakdown</CardTitle>
            <CardDescription>Today's attendance across all departments</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {deptBreakdown && deptBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptBreakdown} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="department" 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                  />
                  <Bar dataKey="percentage" name="Attendance Rate" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No department data available</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}