import { getTranslations } from "@/lib/i18n/server";
import { LoginTabs } from "@/components/login-tabs";
import { IDLE_REASON } from "@/lib/auth/idle";

// First screen every user sees. Kept deliberately short: the project name
// (the header hides it on phones), one sentence on what the system is for,
// and the sign-in card.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { dict } = await getTranslations();
  const sp = await searchParams;
  const idle = sp.reason === IDLE_REASON;

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="flex flex-col items-center text-center">
        <p className="text-sm font-semibold text-(--color-brand)">
          {dict.appName}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-(--color-brand-dark)">
          {dict.login.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-black/65 max-w-sm">
          {dict.login.intro}
        </p>
      </div>

      {idle && (
        <div
          role="status"
          className="mt-6 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 text-center"
        >
          {dict.login.idleNotice}
        </div>
      )}

      <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-black/5">
        <LoginTabs dict={dict} />
      </div>
    </div>
  );
}
