// names.ts — helpers for customer names.

// Up to two capital letters from a name, shown when there is no photo:
// 'Maria Santos' -> 'MS', 'juan' -> 'J', '  ' -> '?'.
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}
