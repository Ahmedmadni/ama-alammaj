import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import {
  mergeService,
  sortServices,
  staticServices,
  type Service,
  type ServiceRow,
} from "@/data/services";

const SELECT =
  "id, slug, title, short_desc, intro, icon, image, category, includes, outcomes, cta_label, cta_url, is_active, show_homepage, sort_order";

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
 * منطق القراءة الفعلي، بلا غلاف createServerFn — يُستخدم من مسارات الصفحات
 * (عبر listPublicServices أدناه) ومن نقاط خادم أخرى خارج موجّه TanStack Start
 * (مثل بناء sitemap.xml في src/server.ts) لا تتوفر فيها سياق الـ AsyncLocalStorage
 * الذي يتطلبه createServerFn.
 */
export async function fetchPublicServices(): Promise<Service[]> {
  try {
    const supabase = publicClient();
    const { data, error } = await supabase
      .from("services")
      .select(SELECT)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error || !data || data.length === 0) return staticServices();
    return sortServices((data as ServiceRow[]).map(mergeService));
  } catch {
    return staticServices();
  }
}

/** الخدمات النشطة العامة (تعمل أثناء التوليد المسبق). */
export const listPublicServices = createServerFn({ method: "GET" }).handler(fetchPublicServices);
