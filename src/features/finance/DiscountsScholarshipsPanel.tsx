// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type {
  DiscountValueType,
  FeeDiscountRecord,
  ScholarshipRecord,
} from '../../types';
import { formatNpr } from '../../utils/finance';

/**
 * Props contract for DiscountsScholarshipsPanel.
 */
interface DiscountsScholarshipsPanelProps {
  isDemoMode?: boolean;
  canManage: boolean;
  discounts: FeeDiscountRecord[];
  scholarships: ScholarshipRecord[];
  onCreateDiscount: (input: {
    name: string;
    valueType: DiscountValueType;
    value: number;
  }) => Promise<void> | void;
  onCreateScholarship: (input: {
    name: string;
    valueType: DiscountValueType;
    value: number;
    budgetNpr: number | null;
  }) => Promise<void> | void;
}

/**
 * Displays and manages institution discount concession rules and scholarships.
 */
export function DiscountsScholarshipsPanel({
  isDemoMode = false,
  canManage,
  discounts,
  scholarships,
  onCreateDiscount,
  onCreateScholarship,
}: DiscountsScholarshipsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  // Component state for disc/scholarship forms and submitting guards.
  const [discName, setDiscName] = useState('');
  const [discType, setDiscType] = useState<DiscountValueType>('percentage');
  const [discValue, setDiscValue] = useState('');
  const [schName, setSchName] = useState('');
  const [schType, setSchType] = useState<DiscountValueType>('percentage');
  const [schValue, setSchValue] = useState('');
  const [schBudget, setSchBudget] = useState('');
  const [savingDisc, setSavingDisc] = useState(false);
  const [savingSch, setSavingSch] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  // Handles save discount event.
  const handleSaveDiscount = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || savingDisc) return;
    setFeedback(null);
    setSavingDisc(true);
    try {
      await onCreateDiscount({
        name: discName,
        valueType: discType,
        value: Number(discValue),
      });
      setDiscName('');
      setDiscValue('');
      setFeedback({
        tone: 'success',
        message: isDemoMode
          ? financeCommT.finance.demoMode.simulatedActionNotice
          : financeCommT.finance.live.savedNotice,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    } finally {
      setSavingDisc(false);
    }
  };

  // Handles save scholarship event.
  const handleSaveScholarship = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || savingSch) return;
    setFeedback(null);
    setSavingSch(true);
    try {
      await onCreateScholarship({
        name: schName,
        valueType: schType,
        value: Number(schValue),
        budgetNpr: schBudget ? Number(schBudget) : null,
      });
      setSchName('');
      setSchValue('');
      setSchBudget('');
      setFeedback({
        tone: 'success',
        message: isDemoMode
          ? financeCommT.finance.demoMode.simulatedActionNotice
          : financeCommT.finance.live.savedNotice,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    } finally {
      setSavingSch(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SurfaceCard className="space-y-4">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {isDemoMode
              ? financeCommT.finance.concessions.discountsList
              : financeCommT.finance.live.concessions.discountsList}
          </h2>
          {canManage ? (
            <form onSubmit={handleSaveDiscount} className="space-y-3 border-b border-[var(--color-border)] pb-4">
              <TextInput
                id="disc-name"
                required
                label={financeCommT.finance.concessions.nameLabel}
                value={discName}
                onChange={(e) => setDiscName(e.target.value)}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectInput
                  id="disc-type"
                  label={financeCommT.finance.concessions.typeLabel}
                  value={discType}
                  onChange={(e) => setDiscType(e.target.value as DiscountValueType)}
                  options={[
                    { value: 'percentage', label: financeCommT.finance.overview.percentageType },
                    { value: 'fixed', label: financeCommT.finance.overview.fixedType },
                  ]}
                />
                <TextInput
                  id="disc-value"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  label={financeCommT.finance.concessions.valueLabel}
                  value={discValue}
                  onChange={(e) => setDiscValue(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={savingDisc}>
                {savingDisc
                  ? financeCommT.common.saving
                  : isDemoMode
                    ? financeCommT.finance.concessions.saveDiscount
                    : financeCommT.finance.live.concessions.saveDiscount}
              </Button>
            </form>
          ) : null}

          {discounts.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {isDemoMode
                ? financeCommT.finance.concessions.emptyDiscounts
                : financeCommT.finance.live.concessions.emptyDiscounts}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {discounts.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <p className="font-medium text-[var(--color-text)]">{d.name}</p>
                    {d.description ? (
                      <p className="text-xs text-[var(--color-text-muted)]">{d.description}</p>
                    ) : null}
                  </div>
                  <span className="font-mono font-semibold tabular-nums-strict text-[var(--color-primary)]">
                    {d.value_type === 'percentage' ? `${d.value}%` : formatNpr(Number(d.value))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-4">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {isDemoMode
              ? financeCommT.finance.concessions.scholarshipsList
              : financeCommT.finance.live.concessions.scholarshipsList}
          </h2>
          {canManage ? (
            <form onSubmit={handleSaveScholarship} className="space-y-3 border-b border-[var(--color-border)] pb-4">
              <TextInput
                id="sch-name"
                required
                label={financeCommT.finance.concessions.nameLabel}
                value={schName}
                onChange={(e) => setSchName(e.target.value)}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <SelectInput
                  id="sch-type"
                  label={financeCommT.finance.concessions.typeLabel}
                  value={schType}
                  onChange={(e) => setSchType(e.target.value as DiscountValueType)}
                  options={[
                    { value: 'percentage', label: financeCommT.finance.overview.percentageType },
                    { value: 'fixed', label: financeCommT.finance.overview.fixedType },
                  ]}
                />
                <TextInput
                  id="sch-value"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  label={financeCommT.finance.concessions.valueLabel}
                  value={schValue}
                  onChange={(e) => setSchValue(e.target.value)}
                />
                <TextInput
                  id="sch-budget"
                  type="number"
                  min="0"
                  step="0.01"
                  label={financeCommT.finance.concessions.budgetLabel}
                  value={schBudget}
                  onChange={(e) => setSchBudget(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={savingSch}>
                {savingSch
                  ? financeCommT.common.saving
                  : isDemoMode
                    ? financeCommT.finance.concessions.saveScholarship
                    : financeCommT.finance.live.concessions.saveScholarship}
              </Button>
            </form>
          ) : null}

          {scholarships.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {isDemoMode
                ? financeCommT.finance.concessions.emptyScholarships
                : financeCommT.finance.live.concessions.emptyScholarships}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {scholarships.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <p className="font-medium text-[var(--color-text)]">{s.name}</p>
                    {s.eligibility_notes ? (
                      <p className="text-xs text-[var(--color-text-muted)]">{s.eligibility_notes}</p>
                    ) : null}
                    {s.budget_npr ? (
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {formatNpr(Number(s.budget_npr))}
                      </p>
                    ) : null}
                  </div>
                  <span className="font-mono font-semibold tabular-nums-strict text-[var(--color-primary)]">
                    {s.value_type === 'percentage' ? `${s.value}%` : formatNpr(Number(s.value))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
