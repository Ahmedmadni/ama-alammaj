import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listServiceRequests from "./tools/list-service-requests";
import updateServiceRequest from "./tools/update-service-request";
import listArticles from "./tools/list-articles";
import createArticleDraft from "./tools/create-article-draft";
import listProjects from "./tools/list-projects";

// The OAuth issuer must be the direct Supabase host; the project ref is the
// only value that survives publish unchanged.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "ama",
  title: "AMA",
  version: "0.1.0",
  instructions:
    "Tools for the AMA BUSINESS SOLUTIONS business-solutions site. Read and update service requests (leads), browse portfolio projects, and list or draft blog articles. All tools act as the signed-in AMA user.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    listServiceRequests,
    updateServiceRequest,
    listProjects,
    listArticles,
    createArticleDraft,
  ] as unknown as Parameters<typeof defineMcp>[0]["tools"],
});
