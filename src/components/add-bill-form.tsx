"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type CustomerOption = {
  id: number;
  name: string;
  customerCode: string | null;
};

type Props = {
  customers: CustomerOption[];
  onSubmitAction: (formData: FormData) => Promise<void>;
};

export function AddBillForm({ customers, onSubmitAction }: Props) {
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
            setSuccess("Bill saved successfully.");
            setFormKey((current) => current + 1);
            router.refresh();
          } catch (submissionError) {
            const message = submissionError instanceof Error ? submissionError.message : "Unable to save bill.";
            setError(message);
          }
        });
      }}
    >
      <div className="field">
        <label htmlFor="customerId">Customer</label>
        <select id="customerId" name="customerId" defaultValue="" required>
          <option value="" disabled>
            Select a customer
          </option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
              {customer.customerCode ? ` (${customer.customerCode})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="field two-col-grid">
        <div className="field">
          <label htmlFor="statementDate">Bill date</label>
          <input id="statementDate" name="statementDate" type="date" required />
        </div>
        <div className="field">
          <label htmlFor="billNumber">Bill ID</label>
          <input id="billNumber" name="billNumber" placeholder="F-175" required />
        </div>
      </div>

      <div className="field">
        <label htmlFor="amount">Amount</label>
        <input id="amount" name="amount" type="number" step="0.01" placeholder="42450" required />
      </div>

      <div className="soft-panel intake-note">
        <strong>Customer is selected first.</strong>
        <p>Choose the customer from the dropdown, then save the bill. Interest will still be calculated automatically up to today.</p>
      </div>

      {error ? <p className="feedback error-text">{error}</p> : null}
      {success ? <p className="feedback success-text">{success}</p> : null}
      <div className="actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save bill"}
        </button>
      </div>
    </form>
  );
}
