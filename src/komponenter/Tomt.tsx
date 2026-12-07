export function Tomt({ rubrik, children }: { rubrik: string; children: React.ReactNode }) {
  return (
    <div className="tomt">
      <h2>{rubrik}</h2>
      <p>{children}</p>
    </div>
  )
}
