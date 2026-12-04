type Props = {
  name: string;
  photoUrl: string;
  /** Technologies taken from the records, with how many records show each. */
  skills: { skill: string; evidenceCount: number }[];
};

/**
 * The portrait, framed like an editor window. The chips are the skills the records show the
 * most (they follow the chosen role), so nothing on the frame is made up.
 */
export function ProfileWindow({ name, photoUrl, skills }: Props) {
  return (
    <figure className="relative order-first mx-auto w-full max-w-[20rem] lg:order-none lg:mx-0 lg:max-w-[26rem]">
      {/* The block behind the frame. */}
      <div
        aria-hidden="true"
        className="bg-signal/20 border-signal/40 absolute inset-0 translate-x-3 translate-y-3 rounded-[14px] border sm:translate-x-4 sm:translate-y-4"
      />

      <div className="panel relative overflow-hidden">
        <div className="border-line flex items-center gap-2 border-b px-4 py-2.5">
          <span aria-hidden="true" className="bg-line h-3 w-3 rounded-full" />
          <span aria-hidden="true" className="bg-line h-3 w-3 rounded-full" />
          <span aria-hidden="true" className="bg-mark h-3 w-3 rounded-full" />
          <figcaption className="text-muted ml-2 truncate font-mono text-sm">
            {name}
          </figcaption>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element -- already a 780px WebP */}
        <img
          src={photoUrl}
          alt={`Portrait of ${name}`}
          width={780}
          height={780}
          fetchPriority="high"
          className="portrait block aspect-square w-full object-cover"
        />
        {skills.length > 0 ? (
          <ul
            aria-label="Technologies the records show most"
            className="border-line flex flex-wrap gap-2 border-t px-4 py-3"
          >
            {skills.map((item) => (
              <li key={item.skill} className="chip font-mono">
                {item.skill}
                <span className="text-muted"> x{item.evidenceCount}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </figure>
  );
}
