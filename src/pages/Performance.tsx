import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Star } from "lucide-react";
import { useState } from "react";

export default function Performance() {
  const { role, user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ user_id: "", rating: "3", feedback: "" });

  const { data: reviews } = useQuery({
    queryKey: ["performance"],
    queryFn: async () => {
      const { data } = await supabase.from("performance").select("*").order("created_at", { ascending: false });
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

  const addReview = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("performance").insert({
        user_id: form.user_id,
        rating: parseInt(form.rating),
        feedback: form.feedback || null,
        given_by: user!.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["performance"] });
      setOpen(false);
      setForm({ user_id: "", rating: "3", feedback: "" });
      toast({ title: "Review submitted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const getProfileName = (userId: string) => profiles?.find((p) => p.user_id === userId)?.name ?? "Unknown";
  const canReview = role === "admin" || role === "team_leader";

  const renderStars = (rating: number) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-4 w-4 ${i <= rating ? "fill-warning text-warning" : "text-border"}`} />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Performance</h1>
          <p className="text-muted-foreground">Reviews and feedback</p>
        </div>
        {canReview && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Add Review</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Performance Review</DialogTitle></DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); addReview.mutate(); }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Employee</Label>
                  <Select value={form.user_id} onValueChange={(v) => setForm({ ...form, user_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                    <SelectContent>
                      {profiles?.filter((p) => p.user_id !== user?.id).map((p) => (
                        <SelectItem key={p.user_id} value={p.user_id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Rating (1-5)</Label>
                  <Input type="number" min="1" max="5" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>Feedback</Label>
                  <Textarea value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} />
                </div>
                <Button type="submit" className="w-full" disabled={addReview.isPending}>Submit Review</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reviews?.length === 0 ? (
          <p className="text-muted-foreground col-span-2 text-center py-8">No reviews yet</p>
        ) : (
          reviews?.map((review) => (
            <Card key={review.id} className="glass-card">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{getProfileName(review.user_id)}</CardTitle>
                  {renderStars(review.rating)}
                </div>
                <p className="text-xs text-muted-foreground">
                  By {getProfileName(review.given_by)} · {new Date(review.created_at).toLocaleDateString()}
                </p>
              </CardHeader>
              {review.feedback && (
                <CardContent>
                  <p className="text-sm text-muted-foreground">{review.feedback}</p>
                </CardContent>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
