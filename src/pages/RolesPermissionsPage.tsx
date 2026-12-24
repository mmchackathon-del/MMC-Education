// Module imports and dependencies.
import { Check, Minus } from 'lucide-react';
import { AlertBanner, SectionHeading, SurfaceCard } from '../components';
import { ALL_PERMISSIONS, ALL_ROLES, ROLE_DEFINITIONS } from '../config/roles';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';

/**
 * Interactive reference displaying all eight roles and their least-privilege permission matrix.
 */
export function RolesPermissionsPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const authT = getAuthTranslations(language);

  return (
    <div className="space-y-8">
      <SectionHeading as="h1" title={authT.roles.title} subtitle={authT.roles.subtitle} />

      <AlertBanner tone="info" title={authT.roles.escalationRuleTitle}>
        <p>{authT.roles.escalationRuleBody}</p>
      </AlertBanner>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ALL_ROLES.map((roleKey) => {
          const def = ROLE_DEFINITIONS[roleKey];
          return (
            <SurfaceCard key={roleKey} className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[var(--color-text)]">
                  {language === 'ne' ? def.labelNe : def.labelEn}
                </h2>
                <span className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums-strict">
                  {def.hierarchyLevel}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                {language === 'ne' ? def.descriptionNe : def.descriptionEn}
              </p>
            </SurfaceCard>
          );
        })}
      </div>

      <SurfaceCard className="p-0 overflow-hidden">
        <div className="border-b border-[var(--color-border)] px-6 py-5 space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {authT.roles.matrixTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {authT.roles.matrixSubtitle}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
                <th className="sticky left-0 bg-[var(--color-surface-muted)] px-4 py-3 font-semibold whitespace-nowrap">
                  {authT.roles.permissionColumn}
                </th>
                {ALL_ROLES.map((roleKey) => {
                  const def = ROLE_DEFINITIONS[roleKey];
                  return (
                    <th key={roleKey} className="px-3 py-3 text-center font-semibold whitespace-nowrap">
                      {language === 'ne' ? def.labelNe : def.labelEn}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-[var(--color-surface-inset)]">
                  <td className="sticky left-0 bg-[var(--color-surface)] px-4 py-3 font-medium text-[var(--color-text)] whitespace-nowrap">
                    {language === 'ne' ? perm.labelNe : perm.labelEn}
                  </td>
                  {ALL_ROLES.map((roleKey) => {
                    const allowed = ROLE_DEFINITIONS[roleKey].permissions.includes(perm.key);
                    return (
                      <td key={roleKey} className="px-3 py-3 text-center">
                        {allowed ? (
                          <span
                            aria-label={authT.roles.granted}
                            className="inline-flex items-center justify-center text-[var(--color-success)]"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </span>
                        ) : (
                          <span
                            aria-label={authT.roles.denied}
                            className="inline-flex items-center justify-center text-[var(--color-text-muted)]"
                          >
                            <Minus className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>
    </div>
  );
}

// Default export for direct or lazy route imports.
export default RolesPermissionsPage;
