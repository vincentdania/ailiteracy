import type { Discount } from "@prisma/client";
import { saveDiscountAction } from "@/app/actions/admin/commerce";
import { ActionForm } from "@/components/admin/action-form";
import { CheckboxField, SelectField, TextField } from "@/components/ui/field";
import { koboToNaira } from "@/lib/money";
import { dateToWatInput } from "@/lib/time";

export function DiscountForm({ discount }: { discount?: Discount }) {
  return <ActionForm action={saveDiscountAction} submitLabel={discount ? "Save discount" : "Create discount"} pendingText="Saving…" variant={discount ? "secondary" : "primary"}>
    {discount && <input type="hidden" name="id" value={discount.id} />}
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField label="Name (for staff)" name="name" required maxLength={120} defaultValue={discount?.name} placeholder="December launch" />
      <TextField label="Code students type" name="code" maxLength={30} defaultValue={discount?.code ?? ""} placeholder="LAUNCH20" hint="Leave empty for an automatic promotion that applies to everyone." />
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <SelectField label="Type" name="kind" defaultValue={discount?.kind ?? "PERCENT"}><option value="PERCENT">Percentage off</option><option value="FIXED">Naira off</option></SelectField>
      <TextField label="Amount" name="value" type="number" min={1} step="any" required defaultValue={discount ? (discount.kind === "PERCENT" ? discount.value : koboToNaira(discount.value)) : undefined} hint="Percent, or Naira for 'Naira off'." />
      <TextField label="Usage limit" name="maxRedemptions" type="number" min={1} defaultValue={discount?.maxRedemptions ?? ""} hint="Empty for no limit." />
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField label="Starts (WAT, optional)" name="startsAt" type="datetime-local" defaultValue={discount?.startsAt ? dateToWatInput(discount.startsAt) : ""} />
      <TextField label="Ends (WAT, optional)" name="endsAt" type="datetime-local" defaultValue={discount?.endsAt ? dateToWatInput(discount.endsAt) : ""} />
    </div>
    <CheckboxField label="Active" name="isActive" defaultChecked={discount?.isActive ?? true} />
  </ActionForm>;
}
