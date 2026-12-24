// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { Button, SelectInput, TextInput } from '../../components';
import {
  getDistrictsForProvince,
  INSTITUTION_TYPE_OPTIONS,
  NEPAL_PROVINCES,
} from '../../config/nepal';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import type { InstitutionFormPayload, InstitutionType } from '../../types';
import {
  validateInstitutionPayload,
  type InstitutionValidationErrors,
} from '../../utils/institutionValidation';

/**
 * Props contract for InstitutionForm.
 */
interface InstitutionFormProps {
  initialValues?: Partial<InstitutionFormPayload>;
  mode: 'create' | 'edit';
  readOnly?: boolean;
  submitting?: boolean;
  onSubmit: (payload: InstitutionFormPayload) => Promise<void>;
  onCancel?: () => void;
}

/**
 * Validated Nepal institution registration and profile editor with province-dependent districts.
 */
export function InstitutionForm({
  initialValues,
  mode,
  readOnly = false,
  submitting = false,
  onSubmit,
  onCancel,
}: InstitutionFormProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const workspaceT = getWorkspaceTranslations(language);

  // Component state for name, code, institution type.
  const [name, setName] = useState(initialValues?.name ?? '');
  const [code, setCode] = useState(initialValues?.code ?? '');
  const [institutionType, setInstitutionType] = useState<InstitutionType>(
    initialValues?.institution_type ?? 'school'
  );
  // Component state for registration number.
  const [registrationNumber, setRegistrationNumber] = useState(
    initialValues?.registration_number ?? ''
  );
  // Component state for province, district, municipality, ward, address, and 6 more.
  const [province, setProvince] = useState(initialValues?.province ?? 'Bagmati');
  const [district, setDistrict] = useState(initialValues?.district ?? 'Kathmandu');
  const [municipality, setMunicipality] = useState(initialValues?.municipality ?? '');
  const [ward, setWard] = useState(initialValues?.ward ?? '');
  const [address, setAddress] = useState(initialValues?.address ?? '');
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [phone, setPhone] = useState(initialValues?.phone ?? '');
  const [website, setWebsite] = useState(initialValues?.website ?? '');
  const [logoUrl, setLogoUrl] = useState(initialValues?.logo_url ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [errors, setErrors] = useState<InstitutionValidationErrors>({});

  const districts = getDistrictsForProvince(province);
  const errText = (key: string | undefined) =>
    key ? workspaceT.institutions.errors[key as keyof typeof workspaceT.institutions.errors] : undefined;

  // Handles province change event.
  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince);
    const nextDistricts = getDistrictsForProvince(nextProvince);
    if (!nextDistricts.includes(district)) {
      setDistrict(nextDistricts[0] ?? '');
    }
  };

  // Handles submit event asynchronously.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) {
      return;
    }
    const payload: InstitutionFormPayload = {
      name,
      code,
      institution_type: institutionType,
      registration_number: registrationNumber || null,
      province,
      district,
      municipality: municipality || null,
      ward: ward || null,
      address: address || null,
      email: email || null,
      phone: phone || null,
      website: website || null,
      logo_url: logoUrl || null,
      description: description || null,
    };
    const nextErrors = validateInstitutionPayload(payload);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextInput
          id="inst-name"
          label={workspaceT.institutions.fields.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errText(errors.name)}
          disabled={readOnly}
          required
        />
        <TextInput
          id="inst-code"
          label={workspaceT.institutions.fields.code}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          error={errText(errors.code)}
          disabled={readOnly || mode === 'edit'}
          required
        />
        <SelectInput
          id="inst-type"
          label={workspaceT.institutions.fields.institutionType}
          value={institutionType}
          onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
          disabled={readOnly}
          options={INSTITUTION_TYPE_OPTIONS.map((item) => ({
            value: item.value,
            label: language === 'ne' ? item.labelNe : item.labelEn,
          }))}
        />
        <TextInput
          id="inst-reg"
          label={workspaceT.institutions.fields.registrationNumber}
          value={registrationNumber}
          onChange={(e) => setRegistrationNumber(e.target.value)}
          disabled={readOnly}
        />
        <SelectInput
          id="inst-province"
          label={workspaceT.institutions.fields.province}
          value={province}
          onChange={(e) => handleProvinceChange(e.target.value)}
          disabled={readOnly}
          options={NEPAL_PROVINCES.map((p) => ({
            value: p.value,
            label: language === 'ne' ? p.labelNe : p.labelEn,
          }))}
        />
        <SelectInput
          id="inst-district"
          label={workspaceT.institutions.fields.district}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          disabled={readOnly}
          options={districts.map((d) => ({ value: d, label: d }))}
        />
        <TextInput
          id="inst-municipality"
          label={workspaceT.institutions.fields.municipality}
          value={municipality}
          onChange={(e) => setMunicipality(e.target.value)}
          disabled={readOnly}
        />
        <TextInput
          id="inst-ward"
          label={workspaceT.institutions.fields.ward}
          value={ward}
          onChange={(e) => setWard(e.target.value)}
          error={errText(errors.ward)}
          disabled={readOnly}
        />
        <TextInput
          id="inst-address"
          label={workspaceT.institutions.fields.address}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          disabled={readOnly}
        />
        <TextInput
          id="inst-email"
          type="email"
          label={workspaceT.institutions.fields.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errText(errors.email)}
          disabled={readOnly}
        />
        <TextInput
          id="inst-phone"
          label={workspaceT.institutions.fields.phone}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errText(errors.phone)}
          disabled={readOnly}
        />
        <TextInput
          id="inst-website"
          type="url"
          label={workspaceT.institutions.fields.website}
          placeholder="https://"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          error={errText(errors.website)}
          disabled={readOnly}
        />
        <div className="md:col-span-2">
          <TextInput
            id="inst-logo"
            type="url"
            label={workspaceT.institutions.fields.logoUrl}
            placeholder="https://"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            error={errText(errors.logo_url)}
            disabled={readOnly}
          />
        </div>
        <div className="md:col-span-2 space-y-1.5">
          <label
            htmlFor="inst-desc"
            className="block text-sm font-medium text-[var(--color-text)]"
          >
            {workspaceT.institutions.fields.description}
          </label>
          <textarea
            id="inst-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={readOnly}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-text)] disabled:opacity-60"
          />
        </div>
      </div>

      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting
              ? workspaceT.common.saving
              : mode === 'create'
                ? workspaceT.institutions.registerButton
                : workspaceT.common.save}
          </Button>
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel}>
              {workspaceT.common.cancel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
