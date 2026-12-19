/** Estilos de texto largo para documentos legales. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <article className="flex flex-col gap-4 text-[15px] leading-relaxed [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1 [&_a]:text-accent [&_a]:underline">
      {children}
    </article>
  );
}
