export type RequestContactFields = {
  name: string;
  phone: string;
  email: string;
  company: string;
};

export type RequestContactField = keyof RequestContactFields;

export function mergeRequestPrefill<T extends RequestContactFields>(
  current: T,
  prefill: Partial<RequestContactFields>,
  touched: ReadonlySet<RequestContactField>,
): T {
  const next = { ...current };
  for (const key of ["name", "phone", "email", "company"] as const) {
    if (!touched.has(key) && !current[key].trim() && prefill[key]?.trim()) {
      next[key] = prefill[key]!.trim();
    }
  }
  return next;
}
