import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Clock, LogIn, LogOut } from "lucide-react";

export default function Attendance() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split("T")[0];

  const { data: records } = useQuery({
    queryKey: ["attendance"],
    queryFn: async () => {
      const { data } = await supabase.from("attendance").select("*").order("date", { ascending: false });
      return data ?? [];
    },
  });

  const { data: profiles } = useQuery({
    queryKey: ["all-profiles"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*");
      return data ?? [];
    },
  });

  const todayRecord = records?.find((r) => r.user_id === user?.id && r.date === today);

  const checkIn = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("attendance").insert({
        user_id: user!.id,
        check_in: new Date().toISOString(),
        date: today,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      toast({ title: "Checked in successfully" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const checkOut = useMutation({
    mutationFn: async () => {
      if (!todayRecord) return;
      const checkOutTime = new Date();
      const checkInTime = new Date(todayRecord.check_in);
      const hours = ((checkOutTime.getTime() - checkInTime.getTime()) / 3600000).toFixed(2);
      const { error } = await supabase.from("attendance").update({
        check_out: checkOutTime.toISOString(),
        total_hours: parseFloat(hours),
      }).eq("id", todayRecord.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      toast({ title: "Checked out successfully" });
    },
  });

  const getProfileName = (userId: string) => profiles?.find((p) => p.user_id === userId)?.name ?? "Unknown";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
          <p className="text-muted-foreground">Track daily attendance</p>
        </div>
        <div className="flex gap-2">
          {!todayRecord ? (
            <Button onClick={() => checkIn.mutate()} className="gap-2">
              <LogIn className="h-4 w-4" /> Check In
            </Button>
          ) : !todayRecord.check_out ? (
            <Button onClick={() => checkOut.mutate()} variant="outline" className="gap-2">
              <LogOut className="h-4 w-4" /> Check Out
            </Button>
          ) : (
            <Badge variant="outline" className="bg-success/10 text-success border-success/20 px-4 py-2">
              <Clock className="mr-2 h-4 w-4" /> {todayRecord.total_hours}h today
            </Badge>
          )}
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Check In</TableHead>
              <TableHead>Check Out</TableHead>
              <TableHead>Hours</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No records</TableCell></TableRow>
            ) : (
              records?.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{getProfileName(r.user_id)}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(r.date).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(r.check_in).toLocaleTimeString()}</TableCell>
                  <TableCell>{r.check_out ? new Date(r.check_out).toLocaleTimeString() : "—"}</TableCell>
                  <TableCell>
                    {r.total_hours ? (
                      <Badge variant="outline">{r.total_hours}h</Badge>
                    ) : (
                      <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20">Active</Badge>
                    )}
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
