"use client";

import { useActionState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { sendContactMessage, type ContactState } from "@/app/(root)/contact/actions";
import { CONTACT_TOPICS } from "@/lib/constants";

type ContactFormProps = {
  defaultName?: string | null;
  defaultEmail?: string | null;
  defaultTopic?: string;
};

const initialState: ContactState = {};

export default function ContactForm({ defaultName, defaultEmail, defaultTopic }: ContactFormProps) {
  const [state, action, pending] = useActionState(sendContactMessage, initialState);

  const selectedTopic =
    defaultTopic && (CONTACT_TOPICS as readonly string[]).includes(defaultTopic)
      ? defaultTopic
      : CONTACT_TOPICS[0];

  if (state.ok) {
    return (
      <div className="contact-form contact-form--success" role="status">
        <CheckCircle2 aria-hidden="true" size={28} />
        <h2>Message sent</h2>
        <p>Thanks for reaching out. We&rsquo;ve received your message and will get back to you soon.</p>
      </div>
    );
  }

  return (
    <form action={action} className="contact-form" noValidate>
      {/* Honeypot */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="visually-hidden"
      />

      {state.error && (
        <div className="contact-form__alert" role="alert">
          <AlertCircle aria-hidden="true" size={16} />
          <span>{state.error}</span>
        </div>
      )}

      <div className="contact-form__field">
        <label htmlFor="cf-name">Name</label>
        <input
          id="cf-name"
          name="name"
          type="text"
          required
          defaultValue={defaultName ?? ""}
          autoComplete="name"
          placeholder="Your name"
        />
        {state.fieldErrors?.name && <p className="contact-form__error">{state.fieldErrors.name}</p>}
      </div>

      <div className="contact-form__field">
        <label htmlFor="cf-email">Email</label>
        <input
          id="cf-email"
          name="email"
          type="email"
          required
          defaultValue={defaultEmail ?? ""}
          autoComplete="email"
          placeholder="you@example.com"
        />
        {state.fieldErrors?.email && <p className="contact-form__error">{state.fieldErrors.email}</p>}
      </div>

      <div className="contact-form__field">
        <label htmlFor="cf-topic">Topic</label>
        <select id="cf-topic" name="topic" defaultValue={selectedTopic}>
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </div>

      <div className="contact-form__field">
        <label htmlFor="cf-message">Message</label>
        <textarea
          id="cf-message"
          name="message"
          rows={5}
          required
          placeholder="Tell us how we can help..."
        />
        {state.fieldErrors?.message && <p className="contact-form__error">{state.fieldErrors.message}</p>}
      </div>

      <button type="submit" disabled={pending} className="btn btn--primary btn--block">
        {pending ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
