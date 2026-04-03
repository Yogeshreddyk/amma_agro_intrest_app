import { revalidatePath } from "next/cache";
import Link from "next/link";

import { AddBillForm } from "@/components/add-bill-form";
import { CustomerForm } from "@/components/customer-form";
import { CustomerList } from "@/components/customer-list";
import {
  createCustomerWithItems,
  createOutstandingItem,
  createSettlement,
  getCustomerOptions,
  getDashboardData,
  sendCustomerOutstandingEmail,
} from "@/lib/actions";
import { getEmailConfigurationStatus } from "@/lib/email";
import { getOutstandingTotals } from "@/lib/outstanding";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string; page?: string; view?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const search = resolvedSearchParams?.search?.trim() ?? "";
  const requestedView = resolvedSearchParams?.view?.trim() ?? "dashboard";
  const view = ["dashboard", "customers", "bills"].includes(requestedView) ? requestedView : "dashboard";
  const requestedPage = Number(resolvedSearchParams?.page ?? "1");
  const page = Number.isNaN(requestedPage) || requestedPage < 1 ? 1 : requestedPage;
  const dashboard = await getDashboardData({ search, page, pageSize: PAGE_SIZE });
  const emailConfig = getEmailConfigurationStatus();
  const customerOptions = await getCustomerOptions();

  const hydratedCustomers = dashboard.customers.map((customer) => {
    const settledAmount = customer.settlements.reduce((sum, settlement) => sum + settlement.amount, 0);
    const totals = getOutstandingTotals(customer.outstandingItems, customer.interestRate, settledAmount);

    return {
      ...customer,
      principal: totals.principal,
      interest: totals.interest,
      grossTotal: totals.grossTotal,
      settledAmount: totals.settledAmount,
      remainingBalance: totals.remainingBalance,
    };
  });

  const totals = hydratedCustomers.reduce(
    (accumulator, customer) => ({
      customers: accumulator.customers + 1,
      bills: accumulator.bills + customer.outstandingItems.length,
      principal: accumulator.principal + customer.principal,
      interest: accumulator.interest + customer.interest,
      settledAmount: accumulator.settledAmount + customer.settledAmount,
      total: accumulator.total + customer.remainingBalance,
    }),
    {
      customers: 0,
      bills: 0,
      principal: 0,
      interest: 0,
      settledAmount: 0,
      total: 0,
    },
  );

  async function handleCreateCustomer(formData: FormData) {
    "use server";

    const name = String(formData.get("name") || "").trim();
    const customerCode = String(formData.get("customerCode") || "").trim();
    const village = String(formData.get("village") || "").trim();
    const phoneNumber = String(formData.get("phoneNumber") || "").trim();
    const whatsappNumber = String(formData.get("whatsappNumber") || "").trim() || phoneNumber;
    const email = String(formData.get("email") || "").trim();
    const interestRate = Number(formData.get("interestRate"));

    if (!name || !phoneNumber || Number.isNaN(interestRate)) {
      throw new Error("Name, phone number, and interest rate are required.");
    }

    await createCustomerWithItems({
      name,
      customerCode,
      village,
      phoneNumber,
      whatsappNumber,
      email,
      interestRate,
    });

    revalidatePath("/");
  }

  async function handleAddBill(formData: FormData) {
    "use server";

    const customerId = Number(formData.get("customerId"));
    const statementDate = String(formData.get("statementDate") || "").trim();
    const billNumber = String(formData.get("billNumber") || "").trim();
    const amount = Number(formData.get("amount"));
    if (!customerId || !statementDate || !billNumber || Number.isNaN(amount)) {
      throw new Error("Bill date, bill ID, and amount are required.");
    }

    await createOutstandingItem({
      customerId,
      statementDate,
      billNumber,
      amount,
    });

    revalidatePath("/");
  }

  async function handleSendEmail(customerId: number) {
    "use server";

    const result = await sendCustomerOutstandingEmail(customerId);
    revalidatePath("/");
    return result;
  }

  async function handleAddSettlement(formData: FormData) {
    "use server";

    const customerId = Number(formData.get("customerId"));
    const amount = Number(formData.get("amount"));
    const paymentDate = String(formData.get("paymentDate") || "").trim();
    const remarks = String(formData.get("remarks") || "").trim();

    await createSettlement({
      customerId,
      amount,
      paymentDate,
      remarks,
    });

    revalidatePath("/");
  }

  return (
    <main>
      <div className="page-shell">
        <header className="appbar panel">
          <div className="appbar-brand">
            <span className="eyebrow">Amma Agro Agencies</span>
            <h1 className="appbar-title">Outstanding Desk</h1>
          </div>
          <nav className="appbar-nav" aria-label="Primary">
            <Link className={`appbar-link ${view === "dashboard" ? "is-active" : ""}`} href="/">
              Dashboard
            </Link>
            <Link className={`appbar-link ${view === "customers" ? "is-active" : ""}`} href="/?view=customers">
              Add customer
            </Link>
            <Link className={`appbar-link ${view === "bills" ? "is-active" : ""}`} href="/?view=bills">
              Add bill
            </Link>
          </nav>
        </header>

        {view === "dashboard" ? (
          <>
            <section className="hero panel hero-panel">
              <div className="hero-copy">
                <span className="eyebrow">Dashboard</span>
                <h1 className="title">Track outstandings, follow up with customers, and monitor exposure from one focused screen.</h1>
                <p className="subtitle">
                  Use the app bar to add customers or add bills. The home screen now stays focused on the live dashboard and customer ledger.
                </p>
              </div>
              <div className="hero-highlight">
                <span className="highlight-label">Visible exposure today</span>
                <strong>Rs.{totals.total.toFixed(2)}</strong>
                <p>Across {totals.customers} customers and {totals.bills} active bills in the current view.</p>
              </div>
            </section>

            <section className="stats-grid">
              <article className="stat-card">
                <span className="stat-label">Visible customers</span>
                <strong>{totals.customers}</strong>
                <p>Filtered by the current search and page.</p>
              </article>
              <article className="stat-card">
                <span className="stat-label">Open bills</span>
                <strong>{totals.bills}</strong>
                <p>Every bill is tracked as its own outstanding record.</p>
              </article>
              <article className="stat-card">
                <span className="stat-label">Principal</span>
                <strong>Rs.{totals.principal.toFixed(2)}</strong>
                <p>Total unpaid bill value for the visible customers.</p>
              </article>
              <article className="stat-card accent">
                <span className="stat-label">Remaining balance</span>
                <strong>Rs.{totals.total.toFixed(2)}</strong>
                <p>Gross dues minus settled amount received from the visible customers.</p>
              </article>
              <article className="stat-card">
                <span className="stat-label">Settled amount</span>
                <strong>Rs.{totals.settledAmount.toFixed(2)}</strong>
                <p>Customer-level payments recorded against the visible ledger.</p>
              </article>
            </section>

            <section className="dashboard-column">
              <div className="panel pad dashboard-header-panel">
                <div className="section-head">
                  <span className="section-kicker">Ledger view</span>
                  <h2 className="section-title">Outstanding dashboard</h2>
                  <p className="section-copy">
                    Search customers by name, code, village, phone number, or email. Bills stay as ledger entries, and settlements are recorded separately at the customer level.
                  </p>
                </div>
                <form className="search-bar" action="/" method="get">
                  <input type="hidden" name="view" value="dashboard" />
                  <input
                    name="search"
                    defaultValue={search}
                    placeholder="Search by customer name, code, village, phone, or email"
                  />
                  <button className="button ghost" type="submit">
                    Search
                  </button>
                </form>
              </div>

              <CustomerList
                customers={hydratedCustomers}
                totalCustomers={dashboard.totalCustomers}
                search={search}
                activePage={dashboard.activePage}
                totalPages={dashboard.totalPages}
                isEmailConfigured={emailConfig.configured}
                emailFrom={emailConfig.from}
                onSendEmailAction={handleSendEmail}
                onAddSettlementAction={handleAddSettlement}
              />
            </section>
          </>
        ) : null}

        {view === "customers" ? (
          <section className="single-panel-layout">
            <div className="panel pad form-panel">
              <div className="section-head">
                <span className="section-kicker">Customer intake</span>
                <h2 className="section-title">Register a customer</h2>
                <p className="section-copy">
                  Create the customer here, then use the app bar to move to Add bill and attach bills from the customer dropdown.
                </p>
              </div>
              <CustomerForm onSubmitAction={handleCreateCustomer} />
            </div>
          </section>
        ) : null}

        {view === "bills" ? (
          <section className="single-panel-layout">
            <div className="panel pad form-panel">
              <div className="section-head">
                <span className="section-kicker">Bill entry</span>
                <h2 className="section-title">Add a bill</h2>
                <p className="section-copy">
                  Choose the customer from the dropdown, enter the bill details, and save it to the ledger.
                </p>
              </div>
              <AddBillForm customers={customerOptions} onSubmitAction={handleAddBill} />
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
