import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_articles",
  title: "List articles",
  description: "List AMA blog articles (drafts included for admins), newest first.",
  inputSchema: {
    published: z.boolean().optional().describe("Filter by published state."),
    limit: z.number().int().min(1).max(100).default(20).describe("Maximum rows to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ published, limit }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("articles")
      .select("id,slug,title,excerpt,category,tags,published,published_at,created_at")
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (typeof published === "boolean") query = query.eq("published", published);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { rows: data ?? [] },
    };
  },
});
