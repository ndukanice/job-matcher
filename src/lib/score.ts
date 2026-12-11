// Pick a color for the score: green is good, amber is okay, rose is low
export function scoreColor(score: number) {
  if (score >= 70) return { ring: "#10b981", text: "text-emerald-600" };
  if (score >= 40) return { ring: "#f59e0b", text: "text-amber-600" };
  return { ring: "#f43f5e", text: "text-rose-600" };
}
