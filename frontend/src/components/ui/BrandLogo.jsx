import logoBoxBlue from "@/assets/logo-box-blue.svg";

/**
 * Official CekEndorse brand logo (LogoBox_Blue.svg).
 */
export function BrandLogo({ className = "h-11 w-11", alt = "CekEndorse" }) {
  return (
    <img
      src={logoBoxBlue}
      alt={alt}
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
}
