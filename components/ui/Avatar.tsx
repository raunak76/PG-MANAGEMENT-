import { getInitials } from '@/lib/utils';

interface AvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Avatar({ name, imageUrl, size = 'md' }: AvatarProps) {
  const sizes = { sm: 32, md: 40, lg: 48, xl: 64 };
  const fontSizes = { sm: '0.7rem', md: '0.85rem', lg: '1rem', xl: '1.25rem' };
  const px = sizes[size];

  return (
    <div
      style={{
        width: px, height: px, borderRadius: '50%',
        background: imageUrl ? 'transparent' : 'linear-gradient(135deg, #0060ad, #68abff)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', flexShrink: 0,
        fontSize: fontSizes[size], fontWeight: 700, color: 'white',
        boxShadow: '0 2px 8px rgba(0,96,173,0.2)',
      }}
    >
      {imageUrl
        ? <img src={imageUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : getInitials(name)
      }
    </div>
  );
}
