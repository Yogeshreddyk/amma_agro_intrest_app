"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";

import { getOutstandingMetrics } from "@/lib/outstanding";

type DashboardCustomer = {
  id: number;
  name: string;
  customerCode: string | null;
  village: string | null;
  phoneNumber: string;
  whatsappNumber: string;
  email: string | null;
  interestRate: number;
  outstandingItems: Array<{
    id: number;
    billNumber: string;
    statementDate: Date;
    amount: number;
    endDate: Date;
  }>;
  settlements: Array<{
    id: number;
    amount: number;
    paymentDate: Date;
    remarks: string | null;
  }>;
  principal: number;
  interest: number;
  grossTotal: number;
  settledAmount: number;
  remainingBalance: number;
};

type Props = {
  customers: DashboardCustomer[];
  totalCustomers: number;
  search: string;
  activePage: number;
  totalPages: number;
  isEmailConfigured: boolean;
  emailFrom: string | null;
  onSendEmailAction: (customerId: number) => Promise<{ messageId: string; skipped: false }>;
  onAddSettlementAction: (formData: FormData) => Promise<void>;
};

function SettlementForm({
  customerId,
  onAddSettlementAction,
}: {
  customerId: number;
  onAddSettlementAction: (formData: FormData) => Promise<void>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  return (
    <form
      key={formKey}
      className="entry-stack"
      action={(formData) => {
        setError(null);
        setSuccess(null);
        formData.set("customerId", String(customerId));

        startTransition(async () => {
          try {
            await onAddSettlementAction(formData);
            setSuccess("Settlement recorded successfully.");
            setFormKey((current) => current + 1);
            router.refresh();
          } catch (submissionError) {
            const message =
              submissionError instanceof Error ? submissionError.message : "Unable to record settlement.";
            setError(message);
          }
        });
      }}
    >
      <input type="hidden" name="customerId" value={customerId} />
      <div className="entry-grid">
        <div className="field compact-field">
          <label htmlFor={`paymentDate-${customerId}`}>Payment date</label>
          <input id={`paymentDate-${customerId}`} name="paymentDate" type="date" required />
        </div>
        <div className="field compact-field">
          <label htmlFor={`amount-${customerId}`}>Settled amount</label>
          <input id={`amount-${customerId}`} name="amount" type="number" step="0.01" placeholder="10000" required />
        </div>
      </div>
      <div className="field compact-field">
        <label htmlFor={`remarks-${customerId}`}>Remarks</label>
        <input id={`remarks-${customerId}`} name="remarks" placeholder="Cash received / bank transfer / note" />
      </div>
      {error ? <p className="feedback error-text">{error}</p> : null}
      {success ? <p className="feedback success-text">{success}</p> : null}
      <div className="actions">
        <button className="button ghost" type="submit" disabled={pending}>
          {pending ? "Saving..." : "Add settlement"}
        </button>
      </div>
    </form>
  );
}

export function CustomerList({
  customers,
  totalCustomers,
  search,
  activePage,
  totalPages,
  isEmailConfigured,
  emailFrom,
  onSendEmailAction,
  onAddSettlementAction,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [emailFeedback, setEmailFeedback] = useState<Record<number, { type: "success" | "error"; message: string }>>({});
  const [openSettlements, setOpenSettlements] = useState<Record<number, boolean>>({});

  const createPageHref = (page: number) => {
    const params = new URLSearchParams();
    if (search) {
      params.set("search", search);
    }
    params.set("page", String(page));
    const query = params.toString();
    return query ? `/?${query}` : "/";
  };

  if (customers.length === 0) {
    return (
      <div className="panel empty-state">
        {search
          ? `No customers matched "${search}". Try a different name, code, village, phone number, or email.`
          : "No customers yet. Add one from the Add customer screen and the dashboard will appear here."}
      </div>
    );
  }

  return (
    <div className="stack">
      {!isEmailConfigured ? (
        <div className="panel soft-panel">
          <h3 className="toolbar-title">Email is not connected yet</h3>
          <p className="toolbar-copy">
            Add `GMAIL_USER` and `GMAIL_APP_PASSWORD` in `.env` to enable Gmail sending.
            {emailFrom ? ` Current sender: ${emailFrom}.` : ""}
          </p>
        </div>
      ) : null}

      <div className="list-toolbar panel soft-panel">
        <div>
          <h3 className="toolbar-title">Customers with outstanding balances</h3>
          <p className="toolbar-copy">
            Showing {customers.length} of {totalCustomers} customers{search ? ` for "${search}"` : ""}.
          </p>
        </div>
        {totalPages > 1 ? (
          <div className="pagination">
            <a
              className={`button ghost ${activePage <= 1 ? "is-disabled" : ""}`}
              href={activePage > 1 ? createPageHref(activePage - 1) : "#"}
              aria-disabled={activePage <= 1}
            >
              Previous
            </a>
            <span className="page-badge">
              Page {activePage} of {totalPages}
            </span>
            <a
              className={`button ghost ${activePage >= totalPages ? "is-disabled" : ""}`}
              href={activePage < totalPages ? createPageHref(activePage + 1) : "#"}
              aria-disabled={activePage >= totalPages}
            >
              Next
            </a>
          </div>
        ) : null}
      </div>

      {customers.map((customer) => (
        <article key={customer.id} className="customer-card">
          <div className="customer-header">
            <div>
              <div className="customer-heading-row">
                <h2 className="customer-title">{customer.name}</h2>
                {customer.customerCode ? <span className="code-badge">{customer.customerCode}</span> : null}
              </div>
              <p className="meta">
                {customer.village ? `Village: ${customer.village} | ` : ""}
                Phone: +{customer.phoneNumber}
                {customer.email ? ` | Email: ${customer.email}` : " | Email: not set"}
              </p>
            </div>
            <div className="actions">
              <button
                className="button ghost"
                type="button"
                disabled={pending || !isEmailConfigured || !customer.email}
                onClick={() =>
                  startTransition(async () => {
                    try {
                      const result = await onSendEmailAction(customer.id);
                      setEmailFeedback((current) => ({
                        ...current,
                        [customer.id]: {
                          type: "success",
                          message: `Email sent successfully. Message ID: ${result.messageId}`,
                        },
                      }));
                    } catch (error) {
                      const message = error instanceof Error ? error.message : "Unable to send email.";
                      setEmailFeedback((current) => ({
                        ...current,
                        [customer.id]: {
                          type: "error",
                          message,
                        },
                      }));
                    }
                  })
                }
              >
                {customer.email ? (isEmailConfigured ? "Send Email" : "Email setup needed") : "Email missing"}
              </button>
              <button
                className="button ghost"
                type="button"
                onClick={() =>
                  setOpenSettlements((current) => ({
                    ...current,
                    [customer.id]: !current[customer.id],
                  }))
                }
              >
                {openSettlements[customer.id] ? "Hide settled" : "Show settled"}
              </button>
            </div>
          </div>

          {emailFeedback[customer.id] ? (
            <p className={`feedback ${emailFeedback[customer.id].type === "error" ? "error-text" : "success-text"}`}>
              {emailFeedback[customer.id].message}
            </p>
          ) : null}

          <div className="summary-bar">
            <div className="metric">
              <span>Principal</span>
              <strong>Rs.{customer.principal.toFixed(2)}</strong>
            </div>
            <div className="metric">
              <span>Interest</span>
              <strong>Rs.{customer.interest.toFixed(2)}</strong>
            </div>
            <div className="metric emphasis">
              <span>Gross total</span>
              <strong>Rs.{customer.grossTotal.toFixed(2)}</strong>
            </div>
            <div className="metric">
              <span>Settled amount</span>
              <strong>Rs.{customer.settledAmount.toFixed(2)}</strong>
            </div>
            <div className="metric emphasis">
              <span>Remaining balance</span>
              <strong>Rs.{customer.remainingBalance.toFixed(2)}</strong>
            </div>
          </div>

          {openSettlements[customer.id] ? (
            <>
              <div className="entry-panel">
                <div className="entry-panel-header">
                  <div>
                    <h3 className="toolbar-title">Add settlement</h3>
                    <p className="toolbar-copy">
                      Record a customer payment against the total outstanding amount instead of closing one bill at a time.
                    </p>
                  </div>
                </div>
                <SettlementForm customerId={customer.id} onAddSettlementAction={onAddSettlementAction} />
              </div>

              {customer.settlements.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Payment date</th>
                        <th>Settlement ID</th>
                        <th>Amount</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customer.settlements.map((settlement) => (
                        <tr key={settlement.id}>
                          <td>{format(new Date(settlement.paymentDate), "dd-MM-yyyy")}</td>
                          <td>{settlement.id}</td>
                          <td>Rs.{settlement.amount.toFixed(2)}</td>
                          <td>{settlement.remarks || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </>
          ) : null}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bill date</th>
                  <th>Bill No.</th>
                  <th>Record ID</th>
                  <th>Amount</th>
                  <th>Calculated up to</th>
                  <th>Days</th>
                  <th>Months</th>
                  <th>Interest</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {customer.outstandingItems.map((item) => {
                  const metrics = getOutstandingMetrics(item, customer.interestRate);

                  return (
                    <tr key={item.id}>
                      <td>{format(new Date(item.statementDate), "dd-MM-yyyy")}</td>
                      <td>{item.billNumber}</td>
                      <td>{item.id}</td>
                      <td>Rs.{item.amount.toFixed(2)}</td>
                      <td>{metrics.formattedAsOfDate}</td>
                      <td>{metrics.overdueDays}</td>
                      <td>{metrics.overdueMonths}</td>
                      <td>Rs.{metrics.interestAmount.toFixed(2)}</td>
                      <td>Rs.{metrics.totalOutstanding.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      ))}
    </div>
  );
}
