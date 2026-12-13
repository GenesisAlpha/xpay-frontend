import Image from "next/image";
import { cn } from "@/lib/utils";

export interface XPayLogoProps {
  variant?: "full" | "compact" | "icon";
  theme?: "auto" | "light" | "dark";
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  className?: string;
}

const sizes = {
  sm: { icon: "w-9", text: "text-[18px]" },
  md: { icon: "w-12", text: "text-[23px]" },
  lg: { icon: "w-16", text: "text-[32px]" },
};

export function XPayLogo({
  variant = "full",
  theme = "auto",
  size = "md",
  animated = true,
  className,
}: XPayLogoProps) {
  return (
    <span
      role="img"
      aria-label="XPay.Expert"
      data-tone={theme}
      className={cn("xpay-brand inline-flex shrink-0 select-none items-center gap-1.5", className)}
    >
      <Image alt="" src="/brand/xpay-symbol.svg" width={72} height={51} unoptimized
        className={cn("h-auto shrink-0", sizes[size].icon, animated && "xpay-mark-motion")} />
      {variant !== "icon" && (
        <span className={cn("whitespace-nowrap font-extrabold italic leading-tight tracking-[-0.045em]", sizes[size].text)}>
          <span>X</span>Pay{variant === "full" && <><span>.</span>Expert</>}
        </span>
      )}
    </span>
  );
}

export default XPayLogo;
