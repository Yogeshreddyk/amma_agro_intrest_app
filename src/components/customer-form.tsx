"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Props = {
  onSubmitAction: (formData: FormData) => Promise<void>;
};

export function CustomerForm({ onSubmitAction }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  return (
    <form
      key={formKey}
      className="form-grid"
      action={(formData) => {
        setError(null);
        setSuccess(null);

        startTransition(async () => {
          try {
            await onSubmitAction(formData);
            setSuccess("Customer saved successfully.");
            setFormKey((current) => current + 1);
            router.refresh();
          } catch (submissionError) {
            const message =
              submissionError instanceof Error ? submissionError.message : "Unable to save customer.";
            setError(message);
          }
        });
      }}
    >
      <div className="field">
        <label htmlFor="name">Customer name</label>
        <input id="name" name="name" placeholder="GIRIJA REDDY 169" required />
      </div>
      <div className="field two-col-grid">
        <div className="field">
          <label htmlFor="customerCode">Customer code</label>
          <input id="customerCode" name="customerCode" placeholder="GIRIJA-169" />
        </div>
        <div className="field">
          <label htmlFor="village">Village</label>
          <input id="village" name="village" placeholder="VADDATTI" />
        </div>
      </div>
      <div className="field two-col-grid">
        <div className="field">
          <label htmlFor="phoneNumber">Phone number</label>
          <input id="phoneNumber" name="phoneNumber" placeholder="9999999999" required />
        </div>
      </div>
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" placeholder="customer@example.com" />
      </div>
      <div className="field">
        <label htmlFor="interestRate">Interest rate (% per year)</label>
        <input id="interestRate" name="interestRate" type="number" step="0.01" defaultValue="5.25" required />
      </div>

      <div className="soft-panel intake-note">
        <strong>Bill entry happens separately.</strong>
        <p>First save the customer here. Then use the "Add bill" section inside that customer card to enter each bill one by one.</p>
      </div>

      {error ? <p className="feedback error-text">{error}</p> : null}
      {success ? <p className="feedback success-text">{success}</p> : null}
      <div className="actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save customer"}
        </button>
      </div>
    </form>
  );
}
