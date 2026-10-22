export type MergeData = Record<string, string | null | undefined>;

const TAG_PATTERN = /\{\{\s*(\w+)\s*\}\}/g;

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

export function renderTemplate(
  template: string,
  data: MergeData,
  options: { html?: boolean } = {},
): string {
  return template.replace(TAG_PATTERN, (_, key: string) => {
    const value = data[key] ?? "";
    return options.html ? escapeHtml(value) : value;
  });
}
