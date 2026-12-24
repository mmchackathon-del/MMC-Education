// Module imports and dependencies.
import { Building2 } from 'lucide-react';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';

/**
 * Compact institution selector displayed in the dashboard header when multiple memberships exist.
 */
export function InstitutionSwitcher() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const workspaceT = getWorkspaceTranslations(language);
  const { accessibleInstitutions, activeInstitutionId, setActiveInstitutionId } =
    useActiveInstitution();

  if (accessibleInstitutions.length <= 1) {
    return null;
  }

  return (
    <div className="hidden md:flex items-center gap-1.5 min-w-0">
      <Building2 className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
      <select
        aria-label={workspaceT.common.activeInstitution}
        value={activeInstitutionId ?? ''}
        onChange={(e) => setActiveInstitutionId(e.target.value)}
        className="min-h-[44px] max-w-[200px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer truncate"
      >
        {accessibleInstitutions.map((inst) => (
          <option key={inst.id} value={inst.id}>
            {inst.name}
          </option>
        ))}
      </select>
    </div>
  );
}
