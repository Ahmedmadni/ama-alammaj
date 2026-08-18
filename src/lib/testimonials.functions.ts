import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import {
  mergeTestimonial,
  testimonials as staticTestimonials,
  type Testimonial,
  type TestimonialRow,
} from "@/data/testimonials";

const SELECT =
  "id, client_name, client_role, quote, service, is_active, is_temporary, sort_order, avatar_url, gender";

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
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
}

/**
 * آراء العملاء النشطة مرتبة حسب ترتيب العرض. عند تعذّر القراءة نرجع إلى
 * النسخة الثابتة حتى لا يظهر القسم فارغًا للزائر.
 */
export const listPublicTestimonials = createServerFn({ method: "GET" }).handler(
  async (): Promise<Testimonial[]> => {
    try {
      const supabase = publicClient();
      const { data, error } = await supabase
        .from("testimonials")
        .select(SELECT)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error || !data || data.length === 0) return staticTestimonials;
      return (data as TestimonialRow[]).map(mergeTestimonial);
    } catch {
      return staticTestimonials;
    }
  },
);
