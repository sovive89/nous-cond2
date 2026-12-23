type TecnisaLogoProps = {
  className?: string;
};

export function TecnisaLogo({ className }: TecnisaLogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 160 46"
      role="img"
      aria-label="Tecnisa"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M23 0L46 23L23 46L0 23L23 0Z" fill="currentColor" />
      <path d="M23 0L46 23H23V0Z" fill="currentColor" fillOpacity="0.78" />
      <path d="M0 23H46M23 22V46" stroke="var(--background)" strokeWidth="2.2" />
      <text
        x="53"
        y="33"
        fill="var(--foreground)"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="30"
        fontStyle="italic"
        fontWeight="800"
        letterSpacing="-1.6"
      >
        TECNISA
      </text>
    </svg>
  );
}
