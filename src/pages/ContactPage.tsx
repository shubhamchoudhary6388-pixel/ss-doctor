import { Check, Copy, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Feature Suggestion');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedSummary, setSubmittedSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address or leave this field blank.';
    }
    if (message.trim().length < 10) {
      next.message = 'Please include at least 10 characters describing your feedback or issue.';
    }
    return next;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const summary = [
      `Topic: ${topic}`,
      `From: ${name.trim()}${email.trim() ? ` (${email.trim()})` : ''}`,
      '',
      message.trim(),
    ].join('\n');

    setSubmittedSummary(summary);
    setCopied(false);
  };

  const handleCopySummary = async () => {
    if (!submittedSummary) return;
    try {
      await navigator.clipboard.writeText(submittedSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleResetForm = () => {
    setName('');
    setEmail('');
    setTopic('Feature Suggestion');
    setMessage('');
    setErrors({});
    setSubmittedSummary(null);
    setCopied(false);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        Contact &amp; Feedback
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
        Found a browser bug, font issue, or have a tool improvement idea? Prepare your feedback
        below. Because Screenshot Doctor runs without a backend database, your message is formatted
        locally so you can copy it directly.
      </p>

      {submittedSummary ? (
        <div
          role="status"
          className="mt-8 rounded-xl border border-emerald-200 bg-white p-6 dark:border-emerald-900/60 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <Check className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Feedback Prepared Locally</h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your feedback summary is validated and ready. Copy the formatted note below or send another
            note.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 whitespace-pre-wrap dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {submittedSummary}
          </pre>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy Feedback Note'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Write Another Message
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 space-y-5 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <label
              htmlFor="contact-name"
              className="block text-sm font-medium text-slate-900 dark:text-slate-200"
            >
              Name <span className="text-red-600">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              aria-invalid={Boolean(errors.name)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.name && (
              <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-sm font-medium text-slate-900 dark:text-slate-200"
            >
              Email (optional)
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.email && (
              <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-topic"
              className="block text-sm font-medium text-slate-900 dark:text-slate-200"
            >
              Topic
            </label>
            <select
              id="contact-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="Feature Suggestion">Feature Suggestion</option>
              <option value="Bug Report">Bug Report</option>
              <option value="Browser Compatibility">Browser Compatibility</option>
              <option value="Privacy Question">Privacy Question</option>
              <option value="General Feedback">General Feedback</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-sm font-medium text-slate-900 dark:text-slate-200"
            >
              Message <span className="text-red-600">*</span>
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your feedback, browser version, or screenshot editing suggestion..."
              aria-invalid={Boolean(errors.message)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.message && (
              <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Prepare Feedback</span>
          </button>
        </form>
      )}
    </div>
  );
}
