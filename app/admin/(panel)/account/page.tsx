import { AccountAccessGate } from "@/components/admin/AccountAccessGate";
import { AccountForm } from "@/components/admin/AccountForm";
import { IntegrationsForm } from "@/components/admin/IntegrationsForm";

export default function AdminAccountPage() {
  return (
    <AccountAccessGate>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Sign-in details, two-step verification, and WhatsApp or email integrations.
        </p>
        <div className="mt-6 space-y-10">
          <AccountForm />
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Integrations</h2>
            <p className="mt-1 mb-6 text-sm text-zinc-500">
              WhatsApp and email for automated order alerts. Orders still save even when these are empty.
            </p>
            <IntegrationsForm />
          </div>
        </div>
      </div>
    </AccountAccessGate>
  );
}
