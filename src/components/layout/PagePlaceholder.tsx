type PagePlaceholderProps = {
  title: string;
  description: string;
};

export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <div className="card flex min-h-[60vh] flex-col items-start justify-center p-8 sm:p-10">
      <h1 className="text-2xl font-medium text-white">{title}</h1>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-void-400">
        {description}
      </p>
    </div>
  );
}
