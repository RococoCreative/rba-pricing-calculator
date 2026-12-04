import { useState } from 'react';
import { Eyebrow, StepHeading, PrimaryButton, Label, assetUrl } from '../ui.jsx';
import ContactFields, { isContactValid, ALL_TOUCHED } from '../ContactFields.jsx';

/* Who the visitor will hear from: photo, name, title, and direct contact. */
function RepCard({ rep }) {
  return (
    <div className="flex items-center gap-4 rounded-xl2 border border-line bg-surface p-4 sm:p-5">
      <img
        src={assetUrl(rep.photo)}
        alt={rep.name}
        className="h-16 w-16 flex-shrink-0 rounded-full object-cover sm:h-20 sm:w-20"
      />
      <div className="min-w-0">
        <p className="font-display text-lg font-bold text-ink">{rep.name}</p>
        <p className="text-sm text-ink-muted">{rep.title}</p>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <a href={`tel:${rep.phone.replace(/\D/g, '')}`} className="font-medium text-accent-ink hover:underline">
            {rep.phone}
          </a>
          <a href={`mailto:${rep.email}`} className="font-medium text-accent-ink hover:underline">
            {rep.email}
          </a>
        </p>
      </div>
    </div>
  );
}

/* Renovation exit: no pricing on this path. Shows the right person for the
 * market (Rob for the GTA, Ryan for cottage country) and a short enquiry form.
 * `sent` switches to the confirmation view; `leadError` means the POST failed. */
export default function RenoContact({ rep, contact, update, onSubmit, submitting, sent, leadError }) {
  const [touched, setTouched] = useState({});
  const markTouched = (field) => setTouched((t) => ({ ...t, [field]: true }));
  const formValid = isContactValid(contact);
  const firstName = rep.name.split(' ')[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(ALL_TOUCHED);
    if (formValid && !submitting) onSubmit();
  };

  if (sent) {
    return (
      <div className="animate-fadeInUp">
        <Eyebrow>{leadError ? 'One More Step' : 'Request Sent'}</Eyebrow>
        <StepHeading
          title={
            leadError
              ? 'We could not send that just now'
              : `Thanks${contact.firstName.trim() ? `, ${contact.firstName.trim()}` : ''}. ${firstName} will be in touch.`
          }
          subtitle={
            leadError
              ? `Please reach ${firstName} directly so we don't lose your project.`
              : 'Want to talk sooner? Reach out directly.'
          }
        />
        <RepCard rep={rep} />
      </div>
    );
  }

  return (
    <div className="animate-fadeInUp">
      <Eyebrow>Renovations & Additions</Eyebrow>
      <StepHeading
        title={`Let's talk it through with ${firstName}`}
        subtitle="Every renovation is different, so we start with a conversation instead of a number."
      />

      <RepCard rep={rep} />

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <ContactFields contact={contact} update={update} touched={touched} markTouched={markTouched} />

        <div>
          <Label htmlFor="message">
            About your project <span className="text-ink-muted/60">(optional)</span>
          </Label>
          <textarea
            id="message"
            rows={3}
            value={contact.message}
            onChange={(e) => update({ message: e.target.value })}
            placeholder="Kitchen, addition, whole-home renovation..."
            className="w-full rounded border border-line bg-surface px-4 py-3 text-ink placeholder-ink-muted/60 outline-none transition focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </div>

        <PrimaryButton type="submit" disabled={!formValid || submitting} className="w-full sm:w-auto">
          {submitting ? 'Sending…' : `Request a Call from ${firstName}`}
        </PrimaryButton>

        <p className="text-xs leading-relaxed text-ink-muted">
          By submitting, you agree to be contacted about your project. We respect
          your privacy and never share your information.
        </p>
      </form>
    </div>
  );
}
