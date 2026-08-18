import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "@/components/masar/navigation";

const title = "تسجيل الدخول | AMA BUSINESS SOLUTIONS";
const description = "تسجيل دخول فريق AMA BUSINESS SOLUTIONS لإدارة الأعمال والمحتوى.";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const raw = s['next'];
    return typeof raw === "string" && raw.startsWith("/") ? { next: raw } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const goNext = () => {
    if (next) {
      window.location.href = next;
      return;
    }
    navigate({ to: "/admin", replace: true });
  };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goNext();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, next]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setMsg("تعذّر تسجيل الدخول: تحقق من البريد وكلمة المرور.");
    goNext();
  }

  async function onGoogle() {
    setMsg(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri:
        window.location.origin + "/auth" + (next ? `?next=${encodeURIComponent(next)}` : ""),
    });
    if (result.error) return setMsg("تعذّر تسجيل الدخول عبر Google.");
    if (result.redirected) return;
    goNext();
  }

  return (
    <div className="mesh-blue grid min-h-screen place-items-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-hairline bg-background p-8 shadow-lift">
        <Link to="/" className="mb-6 inline-flex">
          <Logo />
        </Link>
        <h1 className="text-2xl font-extrabold text-navy">تسجيل الدخول</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          الدخول مخصص لفريق AMA BUSINESS SOLUTIONS لإدارة الأعمال المعروضة في الموقع.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-navy">
              البريد الإلكتروني
            </label>
            <input
              id="email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-navy">
              كلمة المرور
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
          {msg && <p className="text-sm text-primary">{msg}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {loading ? "جارٍ المعالجة…" : "دخول"}
          </button>
        </form>

        <button
          type="button"
          onClick={onGoogle}
          className="mt-3 w-full rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
        >
          المتابعة عبر Google
        </button>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          الحسابات تُمنح من قبل مسؤول النظام فقط.
        </p>
      </div>
    </div>
  );
}
