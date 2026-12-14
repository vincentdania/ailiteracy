import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { normaliseCertificateId } from "@/lib/certificates";

export const metadata: Metadata = { title: "Verify a certificate", description: "Check that a Learn Hyrax certificate is genuine.", alternates: { canonical: "/verify" } };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const normalised = id ? normaliseCertificateId(id) : null;
  if (normalised) redirect(`/verify/${normalised}`);
  return <section className="shell-narrow grid gap-6 py-16 sm:py-20">
    <div className="grid gap-3"><p className="eyebrow">Certificate verification</p><h1 className="display text-[2.2rem] sm:text-[2.8rem]">Verify a certificate</h1><p className="text-lg text-body">Enter the certificate ID printed on a Learn Hyrax certificate, for example <span className="font-mono">HYX-7K3M-9QPD</span>.</p></div>
    {id && !normalised && <Alert tone="warning" live>That doesn&apos;t look like a certificate ID. Check it and try again.</Alert>}
    <form className="card flex flex-wrap items-end gap-3 p-5" role="search">
      <label className="grid min-w-60 flex-1 gap-1 text-sm font-semibold">Certificate ID
        <input name="id" defaultValue={id ?? ""} required autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="HYX-XXXX-XXXX" className="h-12 rounded-xl border border-line-strong bg-surface px-4 font-mono text-base font-normal uppercase" />
      </label>
      <button className={buttonClasses({ size: "lg" })}>Verify</button>
    </form>
  </section>;
}
