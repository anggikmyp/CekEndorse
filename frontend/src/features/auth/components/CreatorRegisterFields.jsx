import { BentoField } from "@/components/ui/BentoField";
import { BentoSelect } from "@/components/ui/BentoSelect";
import { CREATOR_PRIMARY_PLATFORMS } from "../constants/platforms";

/**
 * Creator registration fields:
 * Nama Creator, Email, Password, and Primary Platform dropdown.
 */
export function CreatorRegisterFields({
  values,
  errors,
  onChange,
  disabled = false,
}) {
  return (
    <div className="space-y-3.5">
      <BentoField
        label="Nama Creator"
        name="displayName"
        type="text"
        value={values.displayName}
        onChange={onChange}
        placeholder="Nadya Pratama"
        autoComplete="name"
        maxLength={100}
        error={errors.displayName}
        disabled={disabled}
      />

      <BentoField
        label="Email Aktif"
        name="email"
        type="email"
        value={values.email}
        onChange={onChange}
        placeholder="nadya@pratama.id"
        autoComplete="email"
        maxLength={255}
        error={errors.email}
        disabled={disabled}
      />

      <BentoField
        label="Kata Sandi (Min. 8 karakter)"
        name="password"
        type="password"
        value={values.password}
        onChange={onChange}
        placeholder="Minimal 8 karakter"
        autoComplete="new-password"
        maxLength={128}
        error={errors.password}
        disabled={disabled}
      />

      <BentoSelect
        label="Primary Platform"
        name="primaryPlatform"
        value={values.primaryPlatform}
        onChange={onChange}
        options={CREATOR_PRIMARY_PLATFORMS}
        placeholder="Pilih platform media sosial utama"
        helperText="Platform utama tempat Anda dikenal oleh brand."
        error={errors.primaryPlatform}
        disabled={disabled}
      />
    </div>
  );
}
