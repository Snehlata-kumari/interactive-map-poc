/** Small pieces shared by the About panel and the unit details page. */
import type { PaymentPlan, Project } from "@/lib/schema";
import { SectionTitle } from "../ui";
import { ChatIcon, MailIcon, PhoneIcon } from "../ui/icons";

export function PaymentPlans({ plans }: { plans?: PaymentPlan[] }) {
  if (!plans?.length) return null;
  return (
    <section className="space-y-2">
      <SectionTitle>Payment plan</SectionTitle>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-3">
        {plans.map((plan) => (
          <dl key={plan.name} className="rounded-control border border-line p-3 text-sm">
            <p className="mb-1 font-semibold">{plan.name}</p>
            {plan.steps.map((s) => (
              <div key={s.label} className="flex justify-between gap-3 border-t border-line py-1.5 first-of-type:border-0">
                <dt className="text-ink-muted">{s.label}</dt>
                <dd className="text-end font-medium">{s.value}</dd>
              </div>
            ))}
          </dl>
        ))}
      </div>
    </section>
  );
}

const digits = (s: string) => s.replace(/[^\d+]/g, "");

/** Call / WhatsApp / email links from project.contact. */
export function ContactLinks({ contact }: { contact?: Project["contact"] }) {
  if (!contact) return null;
  const link = "inline-flex h-9 items-center gap-2 rounded-control border border-line px-3 text-sm font-medium hover:bg-surface-muted";
  return (
    <div className="flex flex-wrap gap-2">
      {contact.phone && <a className={link} href={`tel:${digits(contact.phone)}`}><PhoneIcon /> {contact.phone}</a>}
      {contact.whatsapp && <a className={link} href={`https://wa.me/${digits(contact.whatsapp).replace("+", "")}`} target="_blank" rel="noopener noreferrer"><ChatIcon /> WhatsApp</a>}
      {contact.email && <a className={link} href={`mailto:${contact.email}`}><MailIcon /> Email</a>}
    </div>
  );
}

/** Marks placeholder imagery and fictional inventory. */
export function DemoBadge({ project }: { project: Project }) {
  if (!project.about?.demo) return null;
  return (
    <span className="inline-flex items-center rounded-full bg-warn/15 px-2.5 py-0.5 text-xs font-semibold text-warn" title="Placeholder images and fictional inventory, for demonstration only">
      Demo data
    </span>
  );
}

/** Enquiry link: the card's CTA, else an email (or call) to sales. */
export function enquiryHref(project: Project, subject: string): string | undefined {
  const c = project.contact;
  if (c?.email) return `mailto:${c.email}?subject=${encodeURIComponent(subject)}`;
  if (c?.phone) return `tel:${digits(c.phone)}`;
  return undefined;
}
