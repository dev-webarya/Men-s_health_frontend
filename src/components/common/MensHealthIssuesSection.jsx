const MENS_HEALTH_ISSUES = [
  { icon: '💙', title: 'Erectile Dysfunction' },
  { icon: '⏱️', title: 'Premature Ejaculation' },
  { icon: '⏳', title: 'Delayed Ejaculation' },
  { icon: '💔', title: 'Low Libido' },
  { icon: '😰', title: 'Performance Anxiety' },
  { icon: '👶', title: 'Male Infertility' },
  { icon: '🔬', title: 'Low Sperm Count' },
  { icon: '🦠', title: 'Poor Sperm Motility' },
  { icon: '⚡', title: 'Testicular Pain' },
  { icon: '🩺', title: 'Varicocele' },
  { icon: '🛡️', title: 'Sexually Transmitted Infections' },
  { icon: '🔴', title: 'Gonorrhea' },
  { icon: '🟡', title: 'Chlamydia' },
  { icon: '🦠', title: 'Syphilis' },
  { icon: '⚠️', title: 'Genital Herpes' },
  { icon: '🚽', title: 'Urinary Tract Infection (UTI)' },
  { icon: '🔥', title: 'Prostatitis' },
  { icon: '⚪', title: 'Benign Prostatic Hyperplasia' },
  { icon: '📉', title: 'Low Testosterone' },
  { icon: '📐', title: "Peyronie's Disease" },
  { icon: '❤️', title: 'Sexual Health' },
  { icon: '🔬', title: 'Urology' },
  { icon: '🧬', title: 'Andrology' },
  { icon: '🏥', title: 'General Physician' },
];

export default function MensHealthIssuesSection({ className = 'bg-white' }) {
  return (
    <section className={`py-12 px-4 sm:px-6 ${className}`}>
      <div className="mx-auto max-w-7xl">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl md:text-4xl">
          Common Health Issues We Treat
        </h2>
        <p className="mx-auto mt-3 max-w-3xl text-center text-sm font-medium leading-6 text-slate-700 sm:text-base">
          Private specialist care for men&apos;s sexual health, urology, fertility, infections, hormones, and general wellness concerns.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {MENS_HEALTH_ISSUES.map((issue) => (
            <div
              key={issue.title}
              className="flex min-h-[84px] items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition hover:border-teal-300 hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-2xl">
                {issue.icon}
              </span>
              <h3 className="text-sm font-bold leading-5 text-slate-900 sm:text-base">{issue.title}</h3>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
