import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import StatCard from "@/components/dashboard/StatCard";
import { Users, UsersRound, ClipboardList, CalendarOff, CalendarCheck, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { role, user, profile } = useAuth();

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats", role],
    queryFn: async () => {
      const [employees, teams, tasks, leaves, attendance] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("teams").select("id", { count: "exact", head: true }),
        supabase.from("tasks").select("*"),
        supabase.from("leaves").select("*").eq("status", "pending"),
        supabase.from("attendance").select("*").eq("date", new Date().toISOString().split("T")[0]),
      ]);
      return {
        totalEmployees: employees.count ?? 0,
        totalTeams: teams.count ?? 0,
        tasks: tasks.data ?? [],
        pendingLeaves: leaves.data?.length ?? 0,
        todayAttendance: attendance.data?.length ?? 0,
      };
    },
  });

  const tasksByStatus = {
    pending: stats?.tasks.filter((t) => t.status === "pending").length ?? 0,
    in_progress: stats?.tasks.filter((t) => t.status === "in_progress").length ?? 0,
    completed: stats?.tasks.filter((t) => t.status === "completed").length ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, {profile?.name?.split(" ")[0]}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening today.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {role === "admin" && (
          <>
            <StatCard title="Total Employees" value={stats?.totalEmployees ?? 0} icon={Users} color="primary" />
            <StatCard title="Total Teams" value={stats?.totalTeams ?? 0} icon={UsersRound} color="info" />
          </>
        )}
        <StatCard title="Pending Tasks" value={tasksByStatus.pending} icon={ClipboardList} color="warning" />
        <StatCard title="Pending Leaves" value={stats?.pendingLeaves ?? 0} icon={CalendarOff} color="destructive" />
        {role !== "employee" && (
          <StatCard title="Today's Attendance" value={stats?.todayAttendance ?? 0} icon={CalendarCheck} color="success" />
        )}
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Task Overview</h2>
        <div className="flex gap-4">
          <Badge variant="outline" className="px-4 py-2 text-sm">
            Pending: {tasksByStatus.pending}
          </Badge>
          <Badge variant="outline" className="px-4 py-2 text-sm bg-warning/10 border-warning/30 text-warning">
            In Progress: {tasksByStatus.in_progress}
          </Badge>
          <Badge variant="outline" className="px-4 py-2 text-sm bg-success/10 border-success/30 text-success">
            Completed: {tasksByStatus.completed}
          </Badge>
        </div>
      </div>
    </div>
  );
}
