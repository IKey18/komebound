interface Props {
  title: string;
  description?: string;
  id?: string;
}

/** Opens a section of a page. The lime stroke marks the level; it is never used inside cards. */
export default function SectionHeading({ title, description, id }: Props) {
  return (
    <div className="mb-5">
      <h2 id={id} className="flex items-center gap-3 text-xl font-bold leading-snug text-ink sm:text-2xl">
        <span className="h-6 w-1.5 shrink-0 -skew-x-12 bg-lime-strong" aria-hidden />
        {title}
      </h2>
      {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
    </div>
  );
}
