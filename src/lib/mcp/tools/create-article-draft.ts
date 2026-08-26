import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_article_draft",
  title: "Create an article draft",
  description: "Create a new unpublished AMA blog article draft. Requires admin access in the app.",
  inputSchema: {
    slug: z.string().trim().min(1).describe("Unique URL slug."),
    title: z.string().trim().min(1).describe("Article title."),
    content: z.string().trim().min(1).describe("Article body (markdown)."),
    excerpt: z.string().trim().optional().describe("Short summary."),
    category: z.string().trim().optional().describe("Article category."),
    tags: z.array(z.string().trim().min(1)).optional().describe("Tags."),
    seo_title: z.string().trim().optional().describe("SEO title."),
    seo_description: z.string().trim().optional().describe("SEO meta description."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const row = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)) as {
      slug: string;
      title: string;
      content: string;
    };
    const { data, error } = await supabase
      .from("articles")
      .insert({ ...row, published: false })
      .select("id,slug,title,published");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data?.[0]) }],
      structuredContent: { row: data?.[0] },
    };
  },
});
