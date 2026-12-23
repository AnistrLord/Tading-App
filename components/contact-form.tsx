"use client";

import { useState } from "react";
import { CircleCheck, Loader2, Send } from "lucide-react";

const TOPICS = [
  "Account opening",
  "Deposits & withdrawals",
  "Trading & orders",
  "KYC & documents",
  "Partnership",
  "Something else",
];

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, topic, message, website }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send your message. Please try again.");
        setStatus("idle");
        return;
      }
      setStatus("sent");
      setName("");
      setEmail("");
      setPhone("");
      setTopic(TOPICS[0]);
      setMessage("");
    } catch {
      setError("Could not send your message. Please try again.");
      setStatus("idle");
    }
  };

  if (status === "sent") {
    return (
      <div className="contact-success">
        <CircleCheck size={28} />
        <h3>Message sent</h3>
        <p>Thanks for reaching out — our desk will get back to you shortly.</p>
        <button type="button" className="contact-secondary-link" onClick={() => setStatus("idle")}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="contact-grid">
        <div className="contact-field">
          <label htmlFor="contact-name">Full name</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
          />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">Email</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={160}
            required
          />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-phone">Phone (optional)</label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            placeholder="+91 00000 00000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={24}
          />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-topic">Topic</label>
          <select
            id="contact-topic"
            name="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="contact-field contact-field-wide">
          <label htmlFor="contact-message">Message</label>
          <textarea
            id="contact-message"
            name="message"
            placeholder="How can we help?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            minLength={10}
            maxLength={2000}
            required
          />
        </div>
      </div>

      {/* Honeypot field — hidden from real visitors, catches simple bots. */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="contact-honeypot"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      {error ? (
        <p className="contact-error" role="alert">
          {error}
        </p>
      ) : null}

      <button type="submit" className="gold-btn contact-submit" disabled={status === "sending"}>
        {status === "sending" ? (
          <>
            <Loader2 size={16} className="contact-spin" /> Sending…
          </>
        ) : (
          <>
            Send message <Send size={16} />
          </>
        )}
      </button>
    </form>
  );
}
