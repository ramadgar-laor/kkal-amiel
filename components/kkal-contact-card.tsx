import type { KkalContact } from "@/lib/kkal/rep-contacts";
import { initials } from "@/lib/kkal/rep-contacts";

type ContactDict = {
  contactTitle: string;
  contactTitlePlural: string;
  contactIntro: string;
  contactRole: string;
  contactEmail: string;
  contactCall: string;
  contactWhatsapp: string;
};

// "Your KKL contact" card on the ambassador dashboard: who at KKL handles
// the ambassador's country, with direct email / phone / WhatsApp links.
// Display only -- no form; the ambassador reaches out personally.
export function KkalContactCard({
  contacts,
  areaLabel,
  d,
}: {
  contacts: KkalContact[];
  areaLabel: string;
  d: ContactDict;
}) {
  if (!contacts.length) return null;
  const role = d.contactRole.replace("{country}", areaLabel);

  return (
    <div className="rounded-xl bg-white border border-black/5 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-(--color-brand-dark)">
        {contacts.length > 1 ? d.contactTitlePlural : d.contactTitle}
      </h2>
      <p className="text-sm text-black/50 mt-0.5">{d.contactIntro}</p>

      <div
        className={`mt-4 grid gap-4 ${
          contacts.length > 1 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 lg:max-w-[calc(50%-0.5rem)]"
        }`}
      >
        {contacts.map((c) => (
          <div
            key={c.email ?? c.name}
            className="rounded-xl border border-black/5 bg-(--color-brand-light)/40 p-5 flex items-start gap-4 flex-wrap sm:flex-nowrap"
          >
            <div
              aria-hidden
              className="shrink-0 h-14 w-14 rounded-full bg-(--color-brand) text-white flex items-center justify-center text-lg font-bold tracking-wide"
            >
              {initials(c.name)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-lg font-semibold" dir="auto">
                {c.name}
              </div>
              <div className="text-sm text-black/55 mt-0.5">{role}</div>

              <div className="mt-3 flex flex-col gap-1.5 text-sm">
                {c.email && (
                  <a
                    href={`mailto:${c.email}`}
                    className="inline-flex items-center gap-2 text-(--color-brand-dark) hover:text-(--color-brand) w-fit"
                  >
                    <MailIcon />
                    <span className="sr-only">{d.contactEmail}: </span>
                    <span dir="ltr" className="break-all">
                      {c.email}
                    </span>
                  </a>
                )}
                {c.phone && (
                  <a
                    href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-center gap-2 text-(--color-brand-dark) hover:text-(--color-brand) w-fit"
                  >
                    <PhoneIcon />
                    <span className="sr-only">{d.contactCall}: </span>
                    <span dir="ltr">{c.phone}</span>
                  </a>
                )}
              </div>

              {c.whatsappUrl && (
                <a
                  href={c.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-md bg-(--color-accent) text-white text-sm font-medium px-3.5 py-1.5 hover:bg-(--color-accent-dark) transition"
                >
                  <ChatIcon />
                  {d.contactWhatsapp}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-70">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-70">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z" />
    </svg>
  );
}
