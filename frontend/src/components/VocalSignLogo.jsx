import React from 'react';

/**
 * VocalSign App Logo Mark (Blender-rendered studio emblem PNG)
 * Combines stepped voice soundwaves (left) + hand/bird-wing silhouette (right) forming "V".
 */
export default function VocalSignLogo({ size = 36 }) {
  return (
    <img
      src="/assets/vocalsign_logo.png"
      alt="VocalSign"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        objectFit: 'cover',
        display: 'block',
        flexShrink: 0,
        border: '1px solid #2f3a50'
      }}
    />
  );
}
