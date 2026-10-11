import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ScrollReveal from "@/components/ScrollReveal";
import { Plane } from "lucide-react";

const CategoryBar = () => {
  const { isContentManager } = useAuth();
  const { data: categories } = useQuery({
    queryKey: ["nav-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  return (
    <ScrollReveal>
      <div className="container py-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-sm text-muted-foreground font-medium shrink-0 mr-1">Discover:</span>
          {categories?.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="shrink-0 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-primary hover:bg-accent rounded-lg transition-colors"
            >
              {cat.name}
            </Link>
          ))}
          {isContentManager && (
            <Link
              to="/admin"
              className="shrink-0 ml-auto px-3 py-1.5 text-sm font-semibold text-[#20a6eb] bg-[#20a6eb]/10 rounded-lg hover:bg-[#20a6eb]/20 transition-colors flex items-center gap-1.5"
            >
              <Plane className="w-3.5 h-3.5" /> CMS
            </Link>
          )}
        </div>
      </div>
    </ScrollReveal>
  );
};

export default CategoryBar;
