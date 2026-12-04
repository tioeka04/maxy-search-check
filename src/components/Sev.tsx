export default function Sev({ s }: { s: "P0" | "P1" | "P2" }) {
  const label = { P0: "P0 Kritis", P1: "P1 Penting", P2: "P2 Minor" }[s];
  return <span className={`sev ${s}`}>{label}</span>;
}
