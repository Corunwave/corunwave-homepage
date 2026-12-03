type PageHeroProps = {
  title: string;
  description: string;
  /** "compact" shrinks the description for long copy that must stay on its authored lines. */
  descriptionSize?: "default" | "compact";
  /** Pages whose body already has an h1 (e.g. an article) render the hero title as a paragraph. */
  titleAs?: "h1" | "p";
};

/* Shared subpage hero (preview company-hero). Static server component: no client JS. */
const PageHero = ({
  title,
  description,
  descriptionSize = "default",
  titleAs: Title = "h1",
}: PageHeroProps) => {
  return (
    <section className="page-hero" aria-labelledby="page-hero-title">
      <div className="page-hero__content">
        <Title id="page-hero-title" className="page-hero__title">
          {title}
        </Title>
        <p
          className={
            descriptionSize === "compact"
              ? "page-hero__description page-hero__description--compact"
              : "page-hero__description"
          }
        >
          {description.split("\n").map((line) => (
            <span key={line} className="page-hero__line">
              {line}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
};

export default PageHero;
