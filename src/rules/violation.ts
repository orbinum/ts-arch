/**
 * One broken rule: which (`rule`), where (`file` from the workspace root, its 1-based `line`) and
 * what to do about it (`message`).
 */
export interface Violation {
  rule: string;
  file: string;
  line: number;
  message: string;
}
