import { BankAccountForm, DeleteBankAccountButton, TelegramTestButton } from "@/component/admin/forms";
import { PageHeader } from "@/component/admin/ui";
import { listBankAccounts } from "@/lib/admin";
import { getEnvBankAccount } from "@/lib/deposits";
import { requireAdmin } from "@/lib/session";
import { telegramConfigured } from "@/lib/telegram";

export default async function AdminSettingsPage() {
  await requireAdmin("/admin/settings");
  const accounts = await listBankAccounts();
  const envAccount = accounts.length === 0 ? getEnvBankAccount() : null;
  const telegram = telegramConfigured();

  return (
    <>
      <PageHeader title="Settings" description="Where users send deposits, and where you get alerted." />

      <section className="a-card" aria-labelledby="bank-title">
        <h2 id="bank-title" className="a-card__title">Bank accounts for deposits</h2>
        <p className="a-field__hint">
          Active accounts appear on the user&rsquo;s Fund wallet page. With none active, deposits are paused.
        </p>

        {envAccount && (
          <p className="a-field__hint">
            Currently showing default account from environment variables:{" "}
            <strong>{envAccount.bankName} · {envAccount.accountNumber}</strong> ({envAccount.accountName}). Add an
            account below to manage accounts from here instead.
          </p>
        )}

        {accounts.length > 0 && (
          <ul className="a-cat-list">
            {accounts.map((a) => (
              <li key={a.id} className="a-cat-list__item">
                <div className="a-cat-list__head">
                  <p className="a-cat-list__name">{a.bankName} · {a.accountNumber}</p>
                  <span className="a-table__sub">{a.active ? "Shown to users" : "Hidden"}</span>
                  <DeleteBankAccountButton id={a.id} label={`${a.bankName} ${a.accountNumber}`} />
                </div>
                <BankAccountForm account={a} />
              </li>
            ))}
          </ul>
        )}

        <h3 className="a-card__title a-card__title--spaced">Add an account</h3>
        <BankAccountForm />
      </section>

      <section className="a-card" aria-labelledby="tg-title">
        <h2 id="tg-title" className="a-card__title">Telegram alerts</h2>
        {telegram ? (
          <p className="a-field__hint">
            Connected. Every new deposit sends a message with the amount, user, narration code and receipt.
          </p>
        ) : (
          <div className="a-field__hint">
            <p>Not connected. To set it up:</p>
            <ol className="a-steps">
              <li>In Telegram, message <strong>@BotFather</strong>, send <code>/newbot</code> and copy the token.</li>
              <li>Send any message to your new bot (or add it to your admin group).</li>
              <li>Open <code>https://api.telegram.org/bot&lt;token&gt;/getUpdates</code> and copy <code>chat.id</code>.</li>
              <li>Set <code>TELEGRAM_BOT_TOKEN</code> and <code>TELEGRAM_CHAT_ID</code>, then redeploy.</li>
            </ol>
          </div>
        )}
        <TelegramTestButton />
      </section>
    </>
  );
}
