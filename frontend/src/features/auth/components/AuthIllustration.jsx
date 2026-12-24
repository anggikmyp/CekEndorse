import creatorIllustration from "@/assets/creator-illustration.svg";

/**
 * Official editorial illustration for Desktop Register right panel.
 */
export function AuthIllustration() {
  return (
    <div className="w-full flex items-center justify-center select-none px-2">
      <img
        src={creatorIllustration}
        alt="Ilustrasi kreator CekEndorse meninjau tawaran endorse"
        className="w-full max-w-[480px] xl:max-w-[520px] h-auto object-contain"
      />
    </div>
  );
}
