import { Eyebrow, StepHeading, ImageOption, ScaleOption, TextOption, TextInput } from './ui.jsx';
import { needsText } from '../config/questions.js';

/* Grid + photo shape per layout/column count. Class names are written out in
 * full so Tailwind can see them. */
const LAYOUTS = {
  'image-2': { grid: 'grid-cols-2 gap-3 sm:gap-4', aspect: 'aspect-[4/3]' },
  'image-3': { grid: 'grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4', aspect: 'aspect-[16/9] sm:aspect-[3/4]' },
  'image-4': { grid: 'grid-cols-2 gap-3 sm:grid-cols-4', aspect: 'aspect-[4/3] sm:aspect-square' },
  'scale-3': { grid: 'grid-cols-1 gap-3 sm:grid-cols-3' },
  'text-2': { grid: 'grid-cols-1 gap-3 sm:grid-cols-2' },
  'text-3': { grid: 'grid-cols-2 gap-3 sm:grid-cols-3' },
  'text-4': { grid: 'grid-cols-2 gap-3 sm:grid-cols-4' },
};

/* One grid of option cards for a single field. */
function OptionGrid({ layout, columns, compact, type, options, value, onPick, label }) {
  const { grid, aspect } = LAYOUTS[`${layout}-${columns}`] ?? LAYOUTS['text-2'];
  const isSelected = (key) => (type === 'multi' ? value.includes(key) : value === key);

  return (
    <div className={`grid ${grid}`} role={type === 'multi' ? 'group' : 'radiogroup'} aria-label={label}>
      {options.map((opt, i) => {
        const props = { option: opt, selected: isSelected(opt.key), onSelect: () => onPick(opt.key) };
        if (layout === 'image')
          return (
            <ImageOption
              key={opt.key}
              {...props}
              aspectClass={aspect}
              compact={compact}
              tightMobile={columns === 2}
            />
          );
        if (layout === 'scale') return <ScaleOption key={opt.key} {...props} level={i} />;
        return <TextOption key={opt.key} {...props} dense={columns >= 3} />;
      })}
    </div>
  );
}

const SubHeading = ({ children }) => (
  <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-ink-muted">{children}</h3>
);

/**
 * Renders one question from src/config/questions.js.
 * `selections` is the full answer state. `onAnswer(field, key)` is called on
 * every tap and `onText(field, text)` on typing; App decides what happens next.
 * `onEnter` fires when Enter is pressed in a completed free-text answer.
 */
export default function QuestionStep({ question, selections, onAnswer, onText, onEnter }) {
  const { type, layout, eyebrow, title, subtitle } = question;

  let body;
  if (type === 'pair') {
    // Two short single-choice questions on one screen.
    body = (
      <div className="space-y-8">
        {question.parts.map((part) => (
          <section key={part.field}>
            <h3 className="mb-3 font-display text-lg font-bold text-ink">{part.title}</h3>
            <OptionGrid
              layout="text"
              type="single"
              columns={part.columns}
              options={part.options}
              value={selections[part.field]}
              onPick={(key) => onAnswer(part.field, key)}
              label={part.title}
            />
          </section>
        ))}
      </div>
    );
  } else if (layout === 'grouped') {
    const value = selections[question.field];
    body = (
      <div className="space-y-7">
        {question.groups.map((group) => (
          <section key={group.label}>
            <SubHeading>{group.label}</SubHeading>
            <OptionGrid
              layout="text"
              type="single"
              columns={question.columns}
              options={group.options}
              value={value}
              onPick={(key) => onAnswer(question.field, key)}
              label={group.label}
            />
          </section>
        ))}
        {needsText(question, value) && (
          <div className="animate-fadeInUp">
            <label htmlFor={question.textField} className="mb-1.5 block text-sm font-medium text-ink-muted">
              Where are you building?
            </label>
            <TextInput
              id={question.textField}
              value={selections[question.textField]}
              onChange={(e) => onText(question.textField, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) onEnter?.();
              }}
              placeholder="Town, lake, or region"
              autoFocus
            />
          </div>
        )}
      </div>
    );
  } else {
    body = (
      <OptionGrid
        layout={layout}
        type={type}
        columns={question.columns}
        compact={question.compact}
        options={question.options}
        value={selections[question.field]}
        onPick={(key) => onAnswer(question.field, key)}
        label={title}
      />
    );
  }

  return (
    <div className="animate-fadeInUp">
      <Eyebrow>{eyebrow}</Eyebrow>
      <StepHeading title={title} subtitle={subtitle} />
      {body}
    </div>
  );
}
