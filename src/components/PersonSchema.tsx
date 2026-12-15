type PersonSchemaProps = {
  name?: string | null | undefined;
  headline?: string | null | undefined;
  linkedinUrl?: string | null | undefined;
  githubUrl?: string | null | undefined;
};

export function PersonSchema({ name, headline, linkedinUrl, githubUrl }: PersonSchemaProps) {
  const sameAs = [linkedinUrl, githubUrl].filter((value): value is string =>
    Boolean(value && /^https:\/\//i.test(value)),
  );
  const schema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: name || "Ashwinraj B",
    description: headline || undefined,
    url: "https://ashwinraj-b.vercel.app/",
    sameAs,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}
