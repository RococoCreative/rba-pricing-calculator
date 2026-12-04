import { useState } from 'react';
import { Eyebrow, StepHeading, PrimaryButton } from '../ui.jsx';
import ContactFields, { isContactValid, ALL_TOUCHED } from '../ContactFields.jsx';

/* Lead Gate: the blurred estimate plus the contact form that unlocks it.
 * First name, last name, email (required); phone (optional).
 * `maskedRange` is a decoy figure (see formatMaskedRange), so the real range
 * never reaches the DOM before the form is submitted. */
export default function LeadGate({ contact, update, onReveal, submitting, maskedRange }) {
  const [touched, setTouched] = useState({});

  const formValid = isContactValid(contact);

  const markTouched = (field) => setTouched((t) => ({ ...t, [field]: true }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(ALL_TOUCHED);
    if (formValid && !submitting) onReveal();
  };

  return (
    <div className="animate-fadeInUp">
      <Eyebrow>Your Estimate Is Ready</Eyebrow>
      <StepHeading
        title="Where should we send it?"
        subtitle="Unlock your estimated range and a copy for your inbox. No spam, just your numbers."
      />

      {/* Locked estimate */}
      <div className="relative mb-8 overflow-hidden rounded-xl2 border border-line bg-surface px-6 py-7 text-center">
        <div className="estimate-blur" aria-hidden="true">
          <p className="text-xs font-medium uppercase tracking-widest text-ink-muted">
            Estimated Cost Range
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-accent sm:text-4xl">
            {maskedRange}
          </p>
        </div>
        <div className="absolute inset-0 flex items-center justify-center bg-base/30">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-accent/50 bg-base/70 text-accent-ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <ContactFields
          contact={contact}
          update={update}
          touched={touched}
          markTouched={markTouched}
        />

        <PrimaryButton type="submit" disabled={!formValid || submitting} className="w-full sm:w-auto">
          {submitting ? 'Revealing…' : 'Reveal My Estimate'}
        </PrimaryButton>

        <p className="text-xs leading-relaxed text-ink-muted">
          By submitting, you agree to be contacted about your project. We respect
          your privacy and never share your information.
        </p>
      </form>
    </div>
  );
}
