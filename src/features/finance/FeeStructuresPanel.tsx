// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { Receipt } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type {
  FeeBillingFrequency,
  FeeCategory,
  FeeStructureRecord,
} from '../../types';
import { formatNpr } from '../../utils/finance';
import { DemoModeBanner } from './DemoModeBanner';

/**
 * Props contract for FeeStructuresPanel.
 */
interface FeeStructuresPanelProps {
  canManage: boolean;
  feeStructures: FeeStructureRecord[];
  onCreateDemoFee: (input: {
    name: string;
    category: FeeCategory;
    frequency: FeeBillingFrequency;
    amountNpr: number;
    dueDate: string | null;
    description: string | null;
    isOptional: boolean;
  }) => void;
  onAssignDemoFee: (feeStructureId: string, classLabel: string) => number;
}

/**
 * Style class lookup for sample classes.
 */
const SAMPLE_CLASSES = [
  'Grade 6 - B',
  'Grade 9 - A',
  'Grade 10 - A',
  'Grade 11 - Management',
  'Grade 12 - Science',
];

/**
 * Displays and simulates NPR fee structures and class assignments strictly on Demo Mode state.
 */
export function FeeStructuresPanel({
  canManage,
  feeStructures,
  onCreateDemoFee,
  onAssignDemoFee,
}: FeeStructuresPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  // Component state for name, category, frequency, amount, due date, and 4 more.
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FeeCategory>('tuition');
  const [frequency, setFrequency] = useState<FeeBillingFrequency>('monthly');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [isOptional, setIsOptional] = useState(false);
  const [assignClassByFee, setAssignClassByFee] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  // Handles create event.
  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setFeedback(null);
    try {
      onCreateDemoFee({
        name,
        category,
        frequency,
        amountNpr: Number(amount),
        dueDate: dueDate || null,
        description: description || null,
        isOptional,
      });
      setName('');
      setAmount('');
      setDueDate('');
      setDescription('');
      setIsOptional(false);
      setFeedback({ tone: 'success', message: financeCommT.finance.demoMode.simulatedActionNotice });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    }
  };

  // Handles assign class event.
  const handleAssignClass = (fee: FeeStructureRecord) => {
    const targetClass = assignClassByFee[fee.id] || SAMPLE_CLASSES[2];
    try {
      const count = onAssignDemoFee(fee.id, targetClass);
      setFeedback({
        tone: 'success',
        message: `${financeCommT.finance.fees.assignSuccess} (${count} · ${targetClass})`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    }
  };

  return (
    <div className="space-y-6">
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage ? (
        <SurfaceCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {financeCommT.finance.fees.createTitle}
            </h2>
            <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
              {financeCommT.finance.demoMode.badge}
            </span>
          </div>
          <DemoModeBanner compact />
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TextInput
                id="fee-name"
                required
                label={financeCommT.finance.fees.nameLabel}
                placeholder={financeCommT.finance.fees.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <SelectInput
                id="fee-category"
                label={financeCommT.finance.fees.categoryLabel}
                value={category}
                onChange={(e) => setCategory(e.target.value as FeeCategory)}
                options={(Object.keys(financeCommT.finance.categories) as FeeCategory[]).map((key) => ({
                  value: key,
                  label: financeCommT.finance.categories[key],
                }))}
              />
              <SelectInput
                id="fee-frequency"
                label={financeCommT.finance.fees.frequencyLabel}
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as FeeBillingFrequency)}
                options={(Object.keys(financeCommT.finance.frequencies) as FeeBillingFrequency[]).map(
                  (key) => ({
                    value: key,
                    label: financeCommT.finance.frequencies[key],
                  })
                )}
              />
              <TextInput
                id="fee-amount"
                type="number"
                required
                min="0"
                step="0.01"
                label={financeCommT.finance.fees.amountLabel}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <TextInput
                id="fee-due"
                type="date"
                label={financeCommT.finance.fees.dueDateLabel}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <TextAreaInput
              id="fee-desc"
              rows={2}
              label={financeCommT.finance.fees.descriptionLabel}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOptional}
                  onChange={(e) => setIsOptional(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{financeCommT.finance.fees.optionalLabel}</span>
              </label>
              <Button type="submit">{financeCommT.finance.fees.saveButton}</Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {financeCommT.finance.fees.heading}
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            {financeCommT.finance.fees.demoAssignHint}
          </p>
        </div>

        {feeStructures.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-2">
            <Receipt className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {financeCommT.finance.fees.emptyTitle}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.fees.nameLabel}</th>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.fees.categoryLabel}</th>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.fees.frequencyLabel}</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">{financeCommT.common.amount}</th>
                  {canManage ? (
                    <th className="py-2.5 font-semibold">{financeCommT.common.actions}</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {feeStructures.map((fee) => (
                  <tr key={fee.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[var(--color-text)]">{fee.name}</p>
                      {fee.description ? (
                        <p className="text-xs text-[var(--color-text-muted)]">{fee.description}</p>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4 text-[var(--color-text-secondary)]">
                      {financeCommT.finance.categories[fee.category]}
                    </td>
                    <td className="py-3 pr-4 text-[var(--color-text-secondary)]">
                      {financeCommT.finance.frequencies[fee.frequency]}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums-strict text-[var(--color-text)]">
                      {formatNpr(Number(fee.amount_npr))}
                    </td>
                    {canManage ? (
                      <td className="py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={financeCommT.finance.fees.classLabel}
                            value={assignClassByFee[fee.id] ?? SAMPLE_CLASSES[2]}
                            onChange={(e) =>
                              setAssignClassByFee((prev) => ({ ...prev, [fee.id]: e.target.value }))
                            }
                            className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text)]"
                          >
                            {SAMPLE_CLASSES.map((cls) => (
                              <option key={cls} value={cls}>
                                {cls}
                              </option>
                            ))}
                          </select>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleAssignClass(fee)}
                          >
                            {financeCommT.finance.fees.assignClassButton}
                          </Button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
