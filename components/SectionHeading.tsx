interface Props {
  eyebrow: string;
  title: string;
  description?: string;
  id?: string;
}

/** The lime eyebrow + bold title used to open each section of a page. */
export default function SectionHeading({ eyebrow, title, description, id }: Props) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-3 mb-1.5">
        <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">{eyebrow}</p>
        <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
      </div>
      <h2 id={id} className="text-xl sm:text-2xl font-black tracking-tight text-white">
        {title}
      </h2>
      {description && <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed max-w-2xl">{description}</p>}
    </div>
  );
}
