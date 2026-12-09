import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, ExternalLink, Sparkles, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { BottomNav } from "@/components/BottomNav";

export const Route = createFileRoute("/_authenticated/projects")({
  component: ProjectsPage,
});

interface Project {
  id: string;
  name: string;
  prompt: string;
  created_at: string;
  updated_at: string;
}

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch (err: unknown) {
      console.error("Error loading projects:", err);
      toast.error("שגיאה בטעינת היצירות");
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("האם אתה בטוח שברצונך למחוק יצירה זו?")) return;

    setDeletingId(id);
    try {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
      setProjects(projects.filter((p) => p.id !== id));
      toast.success("היצירה נמחקה בהצלחה");
    } catch (err: unknown) {
      console.error("Error deleting project:", err);
      toast.error("שגיאה במחיקת היצירה");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#07050d] text-foreground relative overflow-hidden pb-28">
      {/* Background glow effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-purple-600/15 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 rounded-full bg-fuchsia-600/10 blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 rounded-full bg-indigo-600/15 blur-[120px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/5 bg-[#0b0814]/60 backdrop-blur-xl">
        <div className="container max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-fuchsia-500 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-transform group-hover:scale-105">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-purple-200 to-purple-400 bg-clip-text text-transparent">
              Cravio
            </span>
          </Link>

          <Button
            onClick={() => navigate({ to: "/" })}
            className="rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] border border-purple-400/30"
          >
            <Plus className="w-4 h-4 ml-1.5" />
            יצירה חדשה
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="container max-w-6xl mx-auto px-4 py-8 relative z-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">
            היצירות שלי
          </h1>
          <p className="text-muted-foreground text-sm">
            כל המשחקים, היישומים והרעיונות שבנית עם Cravio
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl bg-white/[0.03] border border-white/5 animate-pulse"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 rounded-3xl border border-dashed border-white/10 bg-white/[0.01]">
            <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">
              עדיין אין לך יצירות
            </h3>
            <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
              התחל לבנות את הרעיון הראשון שלך עוד היום באמצעות בינה מלאכותית
            </p>
            <Button
              onClick={() => navigate({ to: "/" })}
              className="rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white"
            >
              <Plus className="w-4 h-4 ml-1.5" />
              צור את האפליקציה הראשונה שלך
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => navigate({ to: "/build/$projectId", params: { projectId: project.id } })}
                className="group relative cursor-pointer rounded-2xl border border-white/10 bg-[#120d1f]/60 hover:bg-[#120d1f]/90 p-5 transition-all duration-300 hover:border-purple-500/40 hover:shadow-[0_8px_30px_rgba(124,58,237,0.25)] backdrop-blur-xl"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                    {project.name || "פרויקט ללא שם"}
                  </h3>
                  <button
                    onClick={(e) => deleteProject(project.id, e)}
                    disabled={deletingId === project.id}
                    aria-label="מחק פרויקט"
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 mb-4 leading-relaxed">
                  {project.prompt || "ללא תיאור"}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-white/5 text-[11px] text-muted-foreground">
                  <span>
                    {new Date(project.updated_at).toLocaleDateString("he-IL", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <span className="flex items-center gap-1 text-purple-400 group-hover:translate-x-[-2px] transition-transform">
                    פתח יצירה <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Floating Bottom Nav */}
      <BottomNav />
    </div>
  );
}
