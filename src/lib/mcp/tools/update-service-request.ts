import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "update_service_request",
  title: "Update a service request",
  description:
    "Update the status and/or internal notes of an AMA service request. Requires admin access in the app.",
  inputSchema: {
    id: z.string().uuid().describe("Service request id."),
    status: z.string().trim().min(1).optional().describe("New status, e.g. contacted, qualified."),
    notes: z.string().trim().min(1).optional().describe("Internal notes to store on the request."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  handler: async ({ id, status, notes }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    if (!status && !notes)
      return {
        content: [{ type: "text", text: "Provide at least one of: status, notes." }],
        isError: true,
      };
    const supabase = supabaseForUser(ctx);
    const patch: { status?: string; notes?: string } = {};
    if (status) patch.status = status;
    if (notes) patch.notes = notes;
    const { data, error } = await supabase
      .from("service_requests")
      .update(patch)
      .eq("id", id)
      .select("id,name,status,notes,updated_at");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data?.length)
      return {
        content: [{ type: "text", text: "No request updated (not found or not permitted)." }],
        isError: true,
      };
    return {
      content: [{ type: "text", text: JSON.stringify(data[0]) }],
      structuredContent: { row: data[0] },
    };
  },
});
