import Image from "next/image"

/** Logos live in public/tools, named after the tool, lower case with dashes. */
export function BuiltWith({ tools }: { tools: string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tools.map((name) => (
        <li key={name} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3">
          <Image src={`/tools/${name.toLowerCase().replace(" ", "-")}.png`} alt="" width={36} height={36} className="size-9 shrink-0 rounded-lg" />
          <span className="min-w-0 font-display text-base font-semibold tracking-tight">{name}</span>
        </li>
      ))}
    </ul>
  )
}
