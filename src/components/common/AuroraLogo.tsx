/**
 * @file src/components/common/AuroraLogo.tsx
 * @description Reusable Aurora brand logo featuring the glowing Aurora swirl emblem.
 */

interface AuroraLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  talking?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7',
  sm: 'w-8 h-8',
  md: 'w-9 h-9',
  lg: 'w-14 h-14',
};

export function AuroraLogo({ size = 'md', talking = false, className = '' }: AuroraLogoProps) {
  const logoSrc = `${import.meta.env.BASE_URL}images/aurora-logo.jpg`;

  return (
    <div
      className={`relative rounded-full aurora-celestial-ring p-[1.5px] shrink-0 ${
        talking ? 'aurora-talking-pulse' : ''
      } ${SIZE_MAP[size]} ${className}`}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-[#050812]">
        <img
          src={logoSrc}
          alt="Aurora Logo"
          className="w-full h-full object-cover object-center scale-105"
        />
      </div>
    </div>
  );
}
