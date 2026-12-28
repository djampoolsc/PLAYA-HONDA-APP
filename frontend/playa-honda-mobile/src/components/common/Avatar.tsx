import './Avatar.css';

interface AvatarProps {
  name: string;
  src?: string;
  size?: number;
  /** 'light' sobre fondos claros; 'dark' sobre fondos azul marino. */
  tone?: 'light' | 'dark';
}

function getInitialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0].charAt(0);
  const second = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return `${first}${second}`.toUpperCase();
}

const Avatar: React.FC<AvatarProps> = ({ name, src, size = 48, tone = 'light' }) => {
  if (src) {
    return (
      <img
        className="ph-avatar ph-avatar--image"
        src={src}
        alt={`Foto de ${name}`}
        width={size}
        height={size}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={`ph-avatar ph-avatar--initials ph-avatar--${tone}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      role="img"
      aria-label={`Avatar de ${name}`}
    >
      {getInitialsFromName(name)}
    </span>
  );
};

export default Avatar;
