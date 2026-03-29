import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, Crown } from "lucide-react";
import { useState } from "react";

export default function Teams() {
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", leader_id: "" });
  const [selectedUserId, setSelectedUserId] = useState("");

  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: async () => {
      const { data } = await supabase.from("teams").select("*").order("created_at", { ascending: false });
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

  const { data: teamMembers } = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data } = await supabase.from("team_members").select("*");
      return data ?? [];
    },
  });

  const createTeam = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("teams").insert({
        name: form.name,
        description: form.description || null,
        leader_id: form.leader_id || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      setOpen(false);
      setForm({ name: "", description: "", leader_id: "" });
      toast({ title: "Team created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const addMember = useMutation({
    mutationFn: async () => {
      if (!selectedTeam || !selectedUserId) return;
      const { error } = await supabase.from("team_members").insert({
        team_id: selectedTeam,
        user_id: selectedUserId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      setMemberOpen(false);
      setSelectedUserId("");
      toast({ title: "Member added" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const getProfileName = (userId: string) => profiles?.find((p) => p.user_id === userId)?.name ?? "Unknown";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Teams</h1>
          <p className="text-muted-foreground">Manage teams and assignments</p>
        </div>
        {role === "admin" && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Create Team</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Team</DialogTitle></DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); createTeam.mutate(); }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Team Name</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Team Leader</Label>
                  <Select value={form.leader_id} onValueChange={(v) => setForm({ ...form, leader_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select leader" /></SelectTrigger>
                    <SelectContent>
                      {profiles?.map((p) => (
                        <SelectItem key={p.user_id} value={p.user_id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={createTeam.isPending}>Create</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teams?.map((team) => {
          const members = teamMembers?.filter((m) => m.team_id === team.id) ?? [];
          return (
            <Card key={team.id} className="glass-card">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{team.name}</CardTitle>
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                    <Users className="mr-1 h-3 w-3" /> {members.length}
                  </Badge>
                </div>
                {team.description && <p className="text-sm text-muted-foreground">{team.description}</p>}
              </CardHeader>
              <CardContent className="space-y-3">
                {team.leader_id && (
                  <div className="flex items-center gap-2 text-sm">
                    <Crown className="h-4 w-4 text-warning" />
                    <span className="font-medium">{getProfileName(team.leader_id)}</span>
                    <Badge variant="outline" className="text-xs">Leader</Badge>
                  </div>
                )}
                <div className="space-y-1">
                  {members.map((m) => (
                    <p key={m.id} className="text-sm text-muted-foreground pl-6">
                      {getProfileName(m.user_id)}
                    </p>
                  ))}
                </div>
                {role === "admin" && (
                  <Dialog open={memberOpen && selectedTeam === team.id} onOpenChange={(v) => { setMemberOpen(v); if (v) setSelectedTeam(team.id); }}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="w-full mt-2">
                        <Plus className="mr-2 h-3 w-3" /> Add Member
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Add Member to {team.name}</DialogTitle></DialogHeader>
                      <div className="space-y-4">
                        <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                          <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                          <SelectContent>
                            {profiles?.filter((p) => !members.some((m) => m.user_id === p.user_id)).map((p) => (
                              <SelectItem key={p.user_id} value={p.user_id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button className="w-full" onClick={() => addMember.mutate()} disabled={!selectedUserId}>Add</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
