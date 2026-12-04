import { useEffect, useMemo, useRef, useState } from 'react';
import Stepper from './components/Stepper.jsx';
import { PrimaryButton, GhostButton, assetUrl } from './components/ui.jsx';
import QuestionStep from './components/QuestionStep.jsx';
import Welcome from './components/steps/Welcome.jsx';
import LeadGate from './components/steps/LeadGate.jsx';
import Results from './components/steps/Results.jsx';
import RenoContact from './components/steps/RenoContact.jsx';
import { getQuestions, isAnswered, needsText, trackOf } from './config/questions.js';
import { addOnsByTrack, locations } from './config/pricingConfig.js';
import { markets, reps } from './config/tracks.js';
import { calculateEstimate, formatMaskedRange } from './lib/calculateEstimate.js';
import { buildLeadPayload, postLead } from './lib/buildLeadPayload.js';
import { track as trackEvent } from './lib/analytics.js';

/* Screen order is built from the answers so far:
 *   New custom home:        welcome → questions → lead gate → results
 *   Renovation or addition: welcome → questions → contact form → confirmation
 * `step` indexes that list. */
const GATE = 'details';
const RESULTS = 'results';
const RENO_CONTACT = 'reno_contact';
const RENO_SENT = 'reno_submitted';

// Pause after a single-choice tap so the selection registers before advancing.
const AUTO_ADVANCE_MS = 320;

// Every answer starts empty, so the user actively picks each one.
const EMPTY_SELECTIONS = {
  projectType: null,
  market: null, // renovation path only
  location: null,
  locationOther: '',
  style: null,
  size: null,
  level: null,
  addOns: [],
  lot: null,
  timeline: null,
};

// Number of questions on the custom-home path (shown on the welcome screen).
const HOME_QUESTION_COUNT = getQuestions({ ...EMPTY_SELECTIONS, projectType: 'newHome' }).length;

export default function App() {
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState(EMPTY_SELECTIONS);
  const [contact, setContact] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [leadError, setLeadError] = useState(''); // set if the lead POST failed
  const advanceTimer = useRef(null);
  const topRef = useRef(null);

  const updateContact = (patch) => setContact((c) => ({ ...c, ...patch }));

  const isReno = selections.projectType === 'renovation';
  const track = trackOf(selections); // 'gta' | 'cottage' | null

  const questions = useMemo(() => getQuestions(selections), [selections.projectType, track]);
  const screens = useMemo(
    () => ['welcome', ...questions, ...(isReno ? [RENO_CONTACT, RENO_SENT] : [GATE, RESULTS])],
    [questions, isReno]
  );
  const screen = screens[Math.min(step, screens.length - 1)];
  const question = typeof screen === 'object' ? screen : null;
  const screenName = question ? question.id : screen;

  // ---- LIVE estimate: recomputed on every selection change ----
  const estimate = useMemo(() => calculateEstimate({ ...selections, track }), [selections, track]);

  // Blurred displays get a decoy figure so the real range stays behind the gate.
  const maskedRange = useMemo(
    () => formatMaskedRange(estimate.low, estimate.high),
    [estimate]
  );

  const goTo = (s) => {
    clearTimeout(advanceTimer.current);
    setStep(Math.max(0, Math.min(s, screens.length - 1)));
  };
  const next = () => goTo(step + 1);
  const back = () => goTo(step - 1);

  // Keep the top of the calculator in view when the screen changes (matters
  // on phones and inside an iframe embed).
  useEffect(() => {
    if (step > 0) topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  // One analytics event per screen view, to measure where visitors drop off.
  useEffect(() => {
    trackEvent('calculator_step', {
      step_name: screenName,
      step_number: step,
      project_type: selections.projectType ?? '',
      market: track ?? '',
    });
  }, [screenName]);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // Warm the cache for the current path's photos once the track is known, so
  // each question appears with its images ready.
  useEffect(() => {
    const id = setTimeout(() => {
      questions.forEach((q) =>
        (q.options ?? []).forEach((o) => {
          if (o.image) new Image().src = assetUrl(o.image);
        })
      );
    }, 400);
    return () => clearTimeout(id);
  }, [questions]);

  const handleAnswer = (field, key) => {
    if (question.type === 'multi') {
      setSelections((s) => ({
        ...s,
        [field]: s[field].includes(key) ? s[field].filter((k) => k !== key) : [...s[field], key],
      }));
      return;
    }

    const nextSelections = { ...selections, [field]: key };
    // Switching between the GTA and cottage tracks changes the add-on list.
    if (field === 'location') {
      const allowed = addOnsByTrack[locations[key]?.track] ?? [];
      nextSelections.addOns = selections.addOns.filter((k) => allowed.includes(k));
    }
    setSelections(nextSelections);

    // Advance once the screen is complete, unless it's waiting on typed text.
    clearTimeout(advanceTimer.current);
    if (isAnswered(question, nextSelections) && !needsText(question, key)) {
      advanceTimer.current = setTimeout(() => setStep((s) => s + 1), AUTO_ADVANCE_MS);
    }
  };

  const handleText = (field, text) => setSelections((s) => ({ ...s, [field]: text }));

  // ---- Form submit (both paths): POST the lead, then ALWAYS move on ----
  const handleSubmit = async () => {
    setSubmitting(true);
    setLeadError('');
    const analytics = { project_type: selections.projectType, market: track ?? '' };
    try {
      const payload = buildLeadPayload({
        contact,
        selections,
        estimate: isReno ? null : estimate,
      });
      await postLead(payload);
      trackEvent('calculator_lead', analytics);
    } catch (err) {
      // Don't block the user on a webhook hiccup — surface a soft notice on
      // the next screen instead.
      console.error('Lead POST failed:', err);
      setLeadError(err.message || 'Failed to submit lead.');
      trackEvent('calculator_lead_error', analytics);
    } finally {
      setSubmitting(false);
      goTo(screens.length - 1);
    }
  };

  const rep = reps[markets[track]?.rep];

  const renderStep = () => {
    if (screen === 'welcome') return <Welcome questionCount={HOME_QUESTION_COUNT} onStart={next} />;
    if (question)
      return (
        <QuestionStep
          key={question.id}
          question={question}
          selections={selections}
          onAnswer={handleAnswer}
          onText={handleText}
          onEnter={next}
        />
      );
    if (screen === GATE)
      return (
        <LeadGate
          contact={contact}
          update={updateContact}
          onReveal={handleSubmit}
          submitting={submitting}
          maskedRange={maskedRange}
        />
      );
    if (screen === RENO_CONTACT || screen === RENO_SENT)
      return (
        <RenoContact
          rep={rep}
          contact={contact}
          update={updateContact}
          onSubmit={handleSubmit}
          submitting={submitting}
          sent={screen === RENO_SENT}
          leadError={leadError}
        />
      );
    return (
      <Results selections={selections} contact={contact} estimate={estimate} leadError={leadError} />
    );
  };

  // Footer nav on question screens. Single-choice questions advance on tap, so
  // "Continue" only appears once they have an answer (e.g. after going Back,
  // or after typing a free-text location).
  const isForm = screen === GATE || screen === RENO_CONTACT;
  const answered = question ? isAnswered(question, selections) : false;
  const continueLabel =
    question?.type === 'multi' && selections[question.field].length === 0 ? 'Skip' : 'Continue';
  // The blurred live estimate only makes sense once the visitor is pricing a home.
  const showTicker = question && !isReno && selections.projectType !== null;

  return (
    <div ref={topRef} className="flex min-h-full items-start justify-center px-4 py-8 sm:items-center sm:py-12">
      <div className="w-full max-w-3xl">
        <header className="mb-6 text-center">
          <p className="font-display text-lg font-bold tracking-wide text-ink">Custom Home Build</p>
          <p className="text-sm text-ink-muted">Instant Estimate Calculator</p>
        </header>

        <div className="overflow-hidden rounded-xl2 border border-line bg-surface/40 p-6 backdrop-blur sm:p-10">
          {(question || isForm) && (
            <Stepper
              current={step - 1}
              total={questions.length + 1}
              label={question ? question.eyebrow : 'Your Details'}
            />
          )}

          {renderStep()}

          {(question || isForm) && (
            <div className="mt-8 flex items-center justify-between gap-4">
              <GhostButton onClick={back}>Back</GhostButton>
              {question &&
                (answered ? (
                  <PrimaryButton onClick={next}>{continueLabel}</PrimaryButton>
                ) : (
                  <p className="text-right text-sm text-ink-muted">
                    {question.type === 'pair' ? 'Answer both to continue' : 'Tap an option to continue'}
                  </p>
                ))}
            </div>
          )}

          {/* Live (blurred) estimate ticker on question screens, for credibility. */}
          {showTicker && (
            <div className="mt-8 border-t border-line pt-5 text-center">
              <p className="text-xs uppercase tracking-widest text-ink-muted">Live Estimate</p>
              <p
                className="estimate-blur mt-1 font-display text-2xl font-bold text-accent"
                aria-hidden="true"
              >
                {maskedRange}
              </p>
            </div>
          )}
        </div>

        {!isReno && (
          <p className="mt-6 text-center text-xs text-ink-muted">
            Estimates are indicative and subject to a full scope review.
          </p>
        )}
      </div>
    </div>
  );
}
