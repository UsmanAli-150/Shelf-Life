import { useState } from 'react';
import { Leaf } from 'lucide-react';

// Shows the photo, or a soft green placeholder if the image cannot load
export default function SmartImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(!src);

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-green-100 to-lime-100 text-green-700 ${className}`} role="img" aria-label={alt}>
        <Leaf size={36} strokeWidth={1.5} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
