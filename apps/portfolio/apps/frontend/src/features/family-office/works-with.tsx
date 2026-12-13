import { useId } from "react";

export type WorksWithTool = {
  name: string;
  detail: string;
  mark: string;
  href?: string;
  logo?: string;
};

/** A quiet grid of neighbouring systems. Product names stay attributed to their owners. */
export function WorksWith({ eyebrow, title, lede, tools, footnote }: {
  eyebrow: string;
  title: string;
  lede: string;
  tools: WorksWithTool[];
  footnote: string;
}) {
  const titleId = useId();
  return (
    <section className="works-with" aria-labelledby={titleId}>
      <p className="works-with-eyebrow">{eyebrow}</p>
      <h2 id={titleId}>{title}</h2>
      <p className="works-with-lede">{lede}</p>
      <ul>
        {tools.map(tool => (
          <li key={tool.name}>
            {tool.logo
              ? <span className="works-with-logo"><img src={tool.logo} alt="" /></span>
              : <span className="works-with-mark" aria-hidden="true">{tool.mark}</span>}
            <div>
              <h3>{tool.href ? <a href={tool.href} target="_blank" rel="noreferrer">{tool.name}</a> : tool.name}</h3>
              <p>{tool.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="works-with-note">{footnote}</p>
    </section>
  );
}
