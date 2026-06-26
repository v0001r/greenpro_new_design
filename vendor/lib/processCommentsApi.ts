const DEFAULT_PROCESS_COMMENTS_GET_PATH = '/process-comments/{urn}';

export function processCommentsGetByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_PROCESS_COMMENTS_GET_BY_URN_PATH?.trim()) ||
    DEFAULT_PROCESS_COMMENTS_GET_PATH;
  return template.replace(/\{urn(_no)?\}/gi, encodeURIComponent(urnNo.trim()));
}
