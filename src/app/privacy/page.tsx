import { CorrectionRequestForm } from "@/components/CorrectionRequestForm";

export const metadata = {
  title: "Privacy, Data Sources & Corrections — WushuPath",
  description:
    "How WushuPath sources Singapore Wushu competition results, protects private training notes, and handles data corrections or removal requests.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Trust &amp; Data · 隐私与更正
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Privacy, Data Sources &amp; Corrections
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)]">
        WushuPath is an independent community platform for Singapore Wushu
        athletes, parents, and coaches. Here is how public results and private
        workspace records are handled.
      </p>

      <div className="mt-8 space-y-6">
        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            1. Public Competition Results
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)]">
            Competition scorecards, school/club affiliations, and rankings are
            imported from publicly published official results (National School
            Games, Singapore National Wushu Championships, and Pesta Sukan).
            Official scores cannot be edited by individual accounts.
          </p>
        </section>

        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            2. Private Training Logbooks &amp; Coach Notes
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--wp-color-slate)]">
            <li>
              <strong>Private by default:</strong> New parent/athlete logbook
              entries start as private (visible only to the author) unless you
              explicitly opt in to share with linked coaches.
            </li>
            <li>
              <strong>Coach-only notes:</strong> Coach debriefs saved as{" "}
              <em>Coach-only</em> are readable only by that coach — neither
              parents nor athletes can view them unless the coach explicitly
              checks <em>Share with family</em>.
            </li>
            <li>
              <strong>Verified connections:</strong> Parent and coach links
              require admin approval before accessing any shared notes.
            </li>
          </ul>
        </section>

        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            3. Optional Profile Details (Birth Year, Chinese Name, Bio)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)]">
            Claimed athletes and approved parents may optionally add a Chinese
            name, birth year (used to calculate SNWC &amp; Pesta Sukan age-group
            eligibility), or short bio. Any detail saved on an athlete profile
            is displayed publicly on that profile page — leave birth year blank
            if you prefer not to publish it.
          </p>
        </section>

        <section
          id="corrections"
          className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]"
        >
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            4. Request a Correction, Name Merge, or Removal
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)]">
            Spot a misspelled name, two athletes with the same name who were
            merged together, a missing school transfer, or want a profile
            detail removed? Submit a request below and it goes straight to the
            admin review queue:
          </p>
          <CorrectionRequestForm />
        </section>
      </div>
    </div>
  );
}
