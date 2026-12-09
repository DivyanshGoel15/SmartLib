/**
 * Consistent PageHeader with title, optional eyebrow/description, and right-aligned actions.
 *
 * @param {Object} props
 * @param {string} [props.eyebrow]
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {React.ReactNode} [props.actions]
 */
export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[rgba(23,22,20,0.14)] pb-5 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#5a4636]">
            {eyebrow}
          </p>
        )}
        <h1 className="font-['Playfair_Display',Georgia,serif] text-2xl font-normal tracking-tight text-[#211f1c] sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-[#746b61]">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
