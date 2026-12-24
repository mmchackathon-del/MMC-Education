// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { Calculator, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { AlertBanner, Button, SelectInput, SurfaceCard, TextInput } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getExamsTranslations } from '../../locales/exams';
import { saveGradingConfig } from '../../services/exams';
import type {
  GradeBoundaryDraft,
  GradeBoundaryRecord,
  GradingConfigRecord,
  GradingMode,
} from '../../types';
import {
  evaluateSubjectResult,
  GRADING_TEMPLATE_PRESETS,
  validateGradeBoundaries,
} from '../../utils/exams';

/**
 * Interface defining GradingConfigPanelProps.
 */
interface GradingConfigPanelProps {
  institutionId: string | null;
  currentUserId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  gradingConfigs: readonly GradingConfigRecord[];
  gradeBoundaries: readonly GradeBoundaryRecord[];
  onRefresh: () => Promise<void>;
}

/**
 * Module constant for default template.
 */
const DEFAULT_TEMPLATE = GRADING_TEMPLATE_PRESETS[0]!;

/**
 * Configures institution-specific grading rules and includes an interactive live calculator preview.
 */
export function GradingConfigPanel({
  institutionId,
  currentUserId,
  canManage,
  isConfigured,
  gradingConfigs,
  gradeBoundaries,
  onRefresh,
}: GradingConfigPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);

  // Component state for config name.
  const [configName, setConfigName] = useState(
    language === 'ne' ? DEFAULT_TEMPLATE.nameNe : DEFAULT_TEMPLATE.nameEn
  );
  // Component state for mode, gpa scale.
  const [mode, setMode] = useState<GradingMode>(DEFAULT_TEMPLATE.mode);
  const [gpaScale, setGpaScale] = useState(
    DEFAULT_TEMPLATE.gpa_scale !== null ? String(DEFAULT_TEMPLATE.gpa_scale) : ''
  );
  // Component state for pass percentage, require component pass.
  const [passPercentage, setPassPercentage] = useState(String(DEFAULT_TEMPLATE.pass_percentage));
  const [requireComponentPass, setRequireComponentPass] = useState(
    DEFAULT_TEMPLATE.require_component_pass
  );
  // Component state for use credit weighted.
  const [useCreditWeighted, setUseCreditWeighted] = useState(
    DEFAULT_TEMPLATE.use_credit_weighted_gpa
  );
  // Component state for enable ranking, is default, boundaries.
  const [enableRanking, setEnableRanking] = useState(false);
  const [isDefault, setIsDefault] = useState(true);
  const [boundaries, setBoundaries] = useState<GradeBoundaryDraft[]>(
    DEFAULT_TEMPLATE.boundaries.map((b) => ({ ...b }))
  );

  // Live calculator preview state working offline and online.
  const [calcTheoryObt, setCalcTheoryObt] = useState('64');
  const [calcTheoryFull, setCalcTheoryFull] = useState('75');
  const [calcPracticalObt, setCalcPracticalObt] = useState('22');
  const [calcPracticalFull, setCalcPracticalFull] = useState('25');

  // Component state for saving, feedback.
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  // Handler for apply template.
  const applyTemplate = (presetId: string) => {
    const preset = GRADING_TEMPLATE_PRESETS.find((t) => t.id === presetId);
    if (!preset) return;
    setConfigName(language === 'ne' ? preset.nameNe : preset.nameEn);
    setMode(preset.mode);
    setGpaScale(preset.gpa_scale !== null ? String(preset.gpa_scale) : '');
    setPassPercentage(String(preset.pass_percentage));
    setRequireComponentPass(preset.require_component_pass);
    setUseCreditWeighted(preset.use_credit_weighted_gpa);
    setBoundaries(preset.boundaries.map((b) => ({ ...b })));
    setFeedback(null);
  };

  // Handler for update boundary.
  const updateBoundary = (index: number, patch: Partial<GradeBoundaryDraft>) => {
    setBoundaries((prev) => prev.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  };

  const addBoundary = () => {
    setBoundaries((prev) => [
      ...prev,
      { label: '', min_percentage: 0, max_percentage: 0, grade_point: null, is_passing: false, description: '' },
    ]);
  };

  // Handler for remove boundary.
  const removeBoundary = (index: number) => {
    setBoundaries((prev) => prev.filter((_, i) => i !== index));
  };

  // Async handler for handle save.
  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !canManage || !isConfigured) return;
    const err = validateGradeBoundaries(boundaries);
    if (err || !configName.trim()) {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveGradingConfig({
        institution_id: institutionId,
        name: configName,
        mode,
        gpa_scale: gpaScale.trim() === '' ? null : Number(gpaScale),
        pass_percentage: Number(passPercentage),
        require_component_pass: requireComponentPass,
        use_credit_weighted_gpa: useCreditWeighted,
        enable_ranking: enableRanking,
        is_default: isDefault,
        created_by: currentUserId,
        boundaries,
      });
      setFeedback({ tone: 'success', message: examsT.grading.configSaved });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setSaving(false);
    }
  };

  const calcPreview = evaluateSubjectResult({
    scheduleId: 'preview',
    subjectId: 'preview',
    subjectName: 'Sample',
    subjectCode: 'SMP',
    theoryFullMarks: Math.max(0, Number(calcTheoryFull) || 0),
    theoryPassMarks: Math.round((Math.max(0, Number(calcTheoryFull) || 0) * (Number(passPercentage) || 35)) / 100),
    practicalFullMarks: Math.max(0, Number(calcPracticalFull) || 0),
    practicalPassMarks: Math.round((Math.max(0, Number(calcPracticalFull) || 0) * (Number(passPercentage) || 35)) / 100),
    creditHours: 4,
    theoryObtained: Math.max(0, Number(calcTheoryObt) || 0),
    practicalObtained: Math.max(0, Number(calcPracticalObt) || 0),
    isAbsent: false,
    mode,
    passPercentage: Number(passPercentage) || 35,
    requireComponentPass,
    boundaries,
  });

  return (
    <div className="space-y-6">
      <AlertBanner tone="info" title={examsT.grading.policyNoteTitle}>
        {examsT.grading.policyNoteBody}
      </AlertBanner>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {/* Selectable editable templates */}
      <SurfaceCard className="space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
          <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{examsT.grading.templatesTitle}</span>
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {GRADING_TEMPLATE_PRESETS.map((preset) => (
            <article
              key={preset.id}
              className="flex flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
            >
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--color-text)]">
                  {language === 'ne' ? preset.nameNe : preset.nameEn}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {language === 'ne' ? preset.descriptionNe : preset.descriptionEn}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => applyTemplate(preset.id)}
              >
                {examsT.grading.applyTemplateButton}
              </Button>
            </article>
          ))}
        </div>
      </SurfaceCard>

      {/* Interactive live calculator verifying boundaries and component rules */}
      <SurfaceCard className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
            <Calculator className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{examsT.grading.calculatorTitle}</span>
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">{examsT.grading.calculatorSubtitle}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextInput
            id="p6-calc-th-obt"
            label={examsT.grading.calcTheoryObtLabel}
            type="number"
            min="0"
            value={calcTheoryObt}
            onChange={(e) => setCalcTheoryObt(e.target.value)}
          />
          <TextInput
            id="p6-calc-th-full"
            label={examsT.grading.calcTheoryFullLabel}
            type="number"
            min="0"
            value={calcTheoryFull}
            onChange={(e) => setCalcTheoryFull(e.target.value)}
          />
          <TextInput
            id="p6-calc-pr-obt"
            label={examsT.grading.calcPracticalObtLabel}
            type="number"
            min="0"
            value={calcPracticalObt}
            onChange={(e) => setCalcPracticalObt(e.target.value)}
          />
          <TextInput
            id="p6-calc-pr-full"
            label={examsT.grading.calcPracticalFullLabel}
            type="number"
            min="0"
            value={calcPracticalFull}
            onChange={(e) => setCalcPracticalFull(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">{examsT.marks.totalHeader}</p>
            <p className="text-lg font-bold tabular-nums-strict text-[var(--color-text)]">
              {calcPreview.totalObtained} / {calcPreview.totalFullMarks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">{examsT.results.percentageHeader}</p>
            <p className="text-lg font-bold tabular-nums-strict text-[var(--color-text)]">
              {calcPreview.percentage}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">{examsT.results.gradeHeader}</p>
            <p className="text-lg font-bold text-[var(--color-primary)]">
              {calcPreview.gradeLabel}
              {calcPreview.gradePoint !== null ? ` (${calcPreview.gradePoint.toFixed(1)})` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">{examsT.grading.calcResultLabel}</p>
            <p
              className={[
                'text-lg font-bold',
                calcPreview.status === 'pass'
                  ? 'text-[var(--color-success)]'
                  : 'text-[var(--color-error)]',
              ].join(' ')}
            >
              {calcPreview.status === 'pass' ? examsT.grading.calcPassText : examsT.grading.calcFailText}
            </p>
          </div>
        </div>
      </SurfaceCard>

      {/* Editable scheme & boundary matrix */}
      <SurfaceCard>
        <form onSubmit={handleSave} className="space-y-5">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {examsT.grading.createConfigTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextInput
              id="p6-grade-name"
              label={examsT.grading.configNameLabel}
              placeholder={examsT.grading.configNamePlaceholder}
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
              required
            />
            <SelectInput
              id="p6-grade-mode"
              label={examsT.grading.modeLabel}
              value={mode}
              onChange={(e) => setMode(e.target.value as GradingMode)}
              options={(['gpa', 'cgpa', 'letter_grade', 'percentage', 'pass_fail'] as const).map(
                (m) => ({ value: m, label: examsT.gradingModes[m] })
              )}
            />
            <TextInput
              id="p6-grade-scale"
              label={examsT.grading.gpaScaleLabel}
              type="number"
              step="0.5"
              min="1"
              max="10"
              value={gpaScale}
              onChange={(e) => setGpaScale(e.target.value)}
            />
            <TextInput
              id="p6-grade-pass"
              label={examsT.grading.passPercentageLabel}
              type="number"
              min="0"
              max="100"
              value={passPercentage}
              onChange={(e) => setPassPercentage(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
              <input
                type="checkbox"
                checked={requireComponentPass}
                onChange={(e) => setRequireComponentPass(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>{examsT.grading.componentPassLabel}</span>
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
              <input
                type="checkbox"
                checked={useCreditWeighted}
                onChange={(e) => setUseCreditWeighted(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>{examsT.grading.creditWeightedLabel}</span>
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
              <input
                type="checkbox"
                checked={enableRanking}
                onChange={(e) => setEnableRanking(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>{examsT.grading.rankingDefaultLabel}</span>
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>{examsT.grading.isDefaultLabel}</span>
            </label>
          </div>

          <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--color-text)]">
                {examsT.grading.boundariesTitle}
              </h3>
              <Button type="button" size="sm" variant="outline" onClick={addBoundary}>
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                {examsT.grading.addBoundaryButton}
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-text-muted)]">
                    <th className="py-2 pr-2 font-semibold">{examsT.grading.gradeLabelCol}</th>
                    <th className="py-2 pr-2 font-semibold">{examsT.grading.minPctCol}</th>
                    <th className="py-2 pr-2 font-semibold">{examsT.grading.maxPctCol}</th>
                    <th className="py-2 pr-2 font-semibold">{examsT.grading.gpaCol}</th>
                    <th className="py-2 pr-2 font-semibold">{examsT.grading.passingCol}</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {boundaries.map((band, idx) => (
                    <tr key={`band-${idx}`}>
                      <td className="py-2 pr-2">
                        <input
                          type="text"
                          aria-label={`${examsT.grading.gradeLabelCol} ${idx + 1}`}
                          value={band.label}
                          onChange={(e) => updateBoundary(idx, { label: e.target.value })}
                          className="min-h-[44px] w-28 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-text)]"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          aria-label={`${examsT.grading.minPctCol} ${idx + 1}`}
                          value={band.min_percentage}
                          onChange={(e) =>
                            updateBoundary(idx, { min_percentage: Number(e.target.value) })
                          }
                          className="min-h-[44px] w-24 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-sm tabular-nums-strict text-[var(--color-text)]"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          aria-label={`${examsT.grading.maxPctCol} ${idx + 1}`}
                          value={band.max_percentage}
                          onChange={(e) =>
                            updateBoundary(idx, { max_percentage: Number(e.target.value) })
                          }
                          className="min-h-[44px] w-24 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-sm tabular-nums-strict text-[var(--color-text)]"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          aria-label={`${examsT.grading.gpaCol} ${idx + 1}`}
                          value={band.grade_point ?? ''}
                          onChange={(e) =>
                            updateBoundary(idx, {
                              grade_point: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="min-h-[44px] w-20 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-sm tabular-nums-strict text-[var(--color-text)]"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`${examsT.grading.passingCol} ${idx + 1}`}
                          checked={band.is_passing}
                          onChange={(e) => updateBoundary(idx, { is_passing: e.target.checked })}
                          className="h-5 w-5 accent-[var(--color-primary)] cursor-pointer"
                        />
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          aria-label={examsT.grading.removeBoundaryLabel}
                          onClick={() => removeBoundary(idx)}
                          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-error)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {canManage && isConfigured && institutionId ? (
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? examsT.common.saving : examsT.grading.saveConfigButton}
              </Button>
            </div>
          ) : null}
        </form>
      </SurfaceCard>

      {/* Saved institution schemes */}
      <SurfaceCard className="space-y-3">
        <h2 className="text-base font-bold text-[var(--color-text)]">{examsT.grading.savedConfigsTitle}</h2>
        {gradingConfigs.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">{examsT.grading.noConfigs}</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {gradingConfigs.map((cfg) => {
              const count = gradeBoundaries.filter((b) => b.grading_config_id === cfg.id).length;
              return (
                <article
                  key={cfg.id}
                  className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--color-text)]">{cfg.name}</h3>
                    {cfg.is_default ? (
                      <span className="rounded-[var(--radius-sm)] bg-[var(--color-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent-soft-text)]">
                        {examsT.grading.defaultBadge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {examsT.gradingModes[cfg.mode]} · {examsT.grading.passPercentageLabel}:{' '}
                    {cfg.pass_percentage}% · {count} bands
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
