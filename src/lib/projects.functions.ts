import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { mapProject, sortProjects, type Project, type ProjectRow } from "@/data/projects";

/**
 * قراءة عامة للأعمال المنشورة (بدون تسجيل دخول) — تعمل أثناء التوليد المسبق.
 * عند تعذّر القراءة (خطأ مؤقت في Supabase/الشبكة) نُرجع قائمة فارغة بدل
 * إسقاط صفحة الأعمال بالكامل، على نفس نمط listPublicServices/listPublicTestimonials.
 * لا تُوجد بيانات أعمال ثابتة بديلة يصح اختلاقها هنا.
 */
export const listPublicProjects = createServerFn({ method: "GET" }).handler(
  async (): Promise<Project[]> => {
    try {
      const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
      const supabase = createClient(process.env["SUPABASE_URL"]!, key, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (input, init) => {
            const h = new Headers(init?.headers);
            if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
              h.delete("Authorization");
            }
            h.set("apikey", key);
            return fetch(input, { ...init, headers: h });
          },
        },
      });

      const { data, error } = await supabase
        .from("projects")
        .select(
          "id, slug, title, url, preview_image, category, description, featured, sort_order, tags",
        )
        .eq("published", true)
        .order("sort_order", { ascending: true });

      if (error) {
        console.error("listPublicProjects:", error.message);
        return [];
      }
      return sortProjects(((data ?? []) as ProjectRow[]).map(mapProject));
    } catch (err) {
      console.error("listPublicProjects:", err);
      return [];
    }
  },
);
