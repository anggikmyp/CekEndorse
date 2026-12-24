import { BentoField } from "@/components/ui/BentoField";
import { BentoSelect } from "@/components/ui/BentoSelect";
import { BRAND_BUSINESS_CATEGORIES } from "../constants/brandCategories";

/**
 * Brand registration fields:
 * Nama Brand, Email, Password, and Jenis / Lini Usaha dropdown.
 */
export function BrandRegisterFields({
  values,
  errors,
  onChange,
  disabled = false,
}) {
  return (
    <div className="space-y-3.5">
      <BentoField
        label="Nama Brand"
        name="brandName"
        type="text"
        value={values.brandName}
        onChange={onChange}
        placeholder="Kopi Senja Nusantara"
        autoComplete="organization"
        maxLength={120}
        error={errors.brandName}
        disabled={disabled}
      />

      <BentoField
        label="Email Aktif"
        name="email"
        type="email"
        value={values.email}
        onChange={onChange}
        placeholder="partnership@kopisenja.id"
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
        label="Jenis / Lini Usaha"
        name="businessCategory"
        value={values.businessCategory}
        onChange={onChange}
        options={BRAND_BUSINESS_CATEGORIES}
        placeholder="Pilih bidang usaha brand"
        helperText="Bidang industri utama dari brand Anda."
        error={errors.businessCategory}
        disabled={disabled}
      />
    </div>
  );
}
