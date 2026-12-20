import { User } from "lucide-react";

interface DefaultAvatarProps {
  src?: string | null;
  alt?: string;
  className?: string;
  iconClassName?: string;
  tone?: "teal" | "slate" | "orange";
}

export function DefaultAvatar({
  src,
  alt = "รูปโปรไฟล์ผู้ใช้งาน",
  className = "h-9 w-9",
  iconClassName = "h-5 w-5",
  tone = "teal",
}: DefaultAvatarProps) {
  let hasImage = false;
  if (typeof src === "string" && src.trim().length > 0) {
    hasImage = true;
  }

  let fallbackBgClass =
    "bg-gradient-to-br from-[#ecfdf5] to-teal-100 text-[#0d9488]";
  if (tone === "slate") {
    fallbackBgClass = "bg-slate-200 text-slate-500";
  } else if (tone === "orange") {
    fallbackBgClass =
      "bg-gradient-to-br from-orange-50 to-amber-100 text-[#ea580c]";
  }

  if (hasImage) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 ${className}`}
      >
        <img
          src={src ?? ""}
          alt={alt}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${fallbackBgClass} ${className}`}
    >
      <User className={iconClassName} strokeWidth={2} />
    </div>
  );
}
