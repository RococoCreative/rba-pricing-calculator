import { Label, TextInput } from './ui.jsx';

/* Basic but solid email format check. */
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** First name, last name, and a valid email are required; phone is optional. */
export function isContactValid(contact) {
  return (
    contact.firstName.trim().length > 0 &&
    contact.lastName.trim().length > 0 &&
    isValidEmail(contact.email)
  );
}

export const ALL_TOUCHED = { firstName: true, lastName: true, email: true };

/* Name, email, and phone inputs shared by the estimate gate and the
 * renovation contact form. `touched` controls when errors show. */
export default function ContactFields({ contact, update, touched, markTouched }) {
  const emailValid = isValidEmail(contact.email);

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName">First Name</Label>
          <TextInput
            id="firstName"
            value={contact.firstName}
            onChange={(e) => update({ firstName: e.target.value })}
            onBlur={() => markTouched('firstName')}
            invalid={touched.firstName && !contact.firstName.trim()}
            placeholder="Jane"
            autoComplete="given-name"
          />
        </div>
        <div>
          <Label htmlFor="lastName">Last Name</Label>
          <TextInput
            id="lastName"
            value={contact.lastName}
            onChange={(e) => update({ lastName: e.target.value })}
            onBlur={() => markTouched('lastName')}
            invalid={touched.lastName && !contact.lastName.trim()}
            placeholder="Doe"
            autoComplete="family-name"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <TextInput
          id="email"
          type="email"
          value={contact.email}
          onChange={(e) => update({ email: e.target.value })}
          onBlur={() => markTouched('email')}
          invalid={touched.email && !emailValid}
          placeholder="jane@example.com"
          autoComplete="email"
        />
        {touched.email && !emailValid && (
          <p className="mt-1.5 text-sm text-red-400">Please enter a valid email address.</p>
        )}
      </div>

      <div>
        <Label htmlFor="phone">
          Phone <span className="text-ink-muted/60">(optional)</span>
        </Label>
        <TextInput
          id="phone"
          type="tel"
          value={contact.phone}
          onChange={(e) => update({ phone: e.target.value })}
          placeholder="(555) 123-4567"
          autoComplete="tel"
        />
      </div>
    </>
  );
}
