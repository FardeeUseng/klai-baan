interface HornbillIconProps {
  className?: string;
}

/**
 * Side-profile Great Hornbill (นกเงือก) emblem mark using currentColor.
 * Features the signature curved beak and arched casque (โหนกนกเงือก).
 */
export function HornbillIcon({ className = "h-4 w-4" }: HornbillIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3.2 20.5C3.0 16.9 3.6 13.0 5.0 9.8C6.0 7.6 7.5 6.4 9.5 6.2C9.8 4.4 11.4 3.0 13.8 3.2C15.5 3.3 16.9 4.0 17.6 5.0C16.7 5.5 15.8 5.9 14.9 6.3C14.3 6.6 13.9 6.9 13.6 7.3C17.2 7.8 20.4 9.9 22.3 13.9C19.6 12.1 16.7 11.2 13.6 11.3C12.8 11.3 12.2 11.5 11.8 11.9C11.3 14.4 11.0 17.4 11.1 20.5H3.2ZM9.2 9.4C9.2 10.05 8.68 10.58 8.03 10.58C7.38 10.58 6.86 10.05 6.86 9.4C6.86 8.75 7.38 8.22 8.03 8.22C8.68 8.22 9.2 8.75 9.2 9.4Z"
      />
    </svg>
  );
}

/**
 * Wide graceful flying hornbill silhouette for subtle ambient brand accents.
 */
export function FlyingHornbillSilhouette({
  className = "h-8 w-20",
}: HornbillIconProps) {
  return (
    <svg
      viewBox="0 0 120 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="currentColor"
        d="M8 29C17 25 26 24 35 24C41 24 46 21 51 16C57 9 63 4 70 2C68 8 68 13 70 18C74 17 79 16 84 16C86 13 89 11 93 11C97 11 100 12 102 14C99 15 97 16 96 17C103 18 110 21 116 27C109 25 102 24 95 25C92 25 90 26 88 27C83 31 76 34 69 36C66 40 61 44 55 46C56 41 55 37 52 34C44 34 36 33 27 32C20 31 14 31 8 29Z"
      />
    </svg>
  );
}
