export function GraphLegend({ note }: { note?: string }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-4 rounded border border-[#25344B] bg-[#0E1725] px-3.5 py-2.5 text-[11px] text-[#A0AEC0]">
      <span className="font-mono text-[10px] font-semibold tracking-wider text-[#718096] uppercase">
        NODE ENCODING
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#3978F6]" /> Ordinary wallet
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#F05267]" /> Known phishing-associated
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#F5A623]" /> Unknown / suspicious
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#22C58B]" /> Verified legitimate
      </span>
      {note && <span className="ml-auto font-mono text-[10px] text-[#718096]">{note}</span>}
    </div>
  )
}