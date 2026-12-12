"use client";

import React, { useState } from "react";
import type { DairyArtworkType } from "@/lib/types";

interface DairyArtworkProps {
  type: DairyArtworkType;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}

export function DairyArtwork({ type, imageUrl, alt, className = "" }: DairyArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={alt}
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#FDF8EB] via-[#FBF2D8] to-[#F3E6C3] ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#F4B41A]/20" />
      <div className="pointer-events-none absolute -bottom-8 -left-6 h-28 w-28 rounded-full bg-[#154734]/10" />

      {type === "milk" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <path
            d="M46 18 H74 L76 30 L84 44 V98 C84 103 80 107 75 107 H45 C40 107 36 103 36 98 V44 L44 30 Z"
            fill="#FFFFFF"
            stroke="#154734"
            strokeWidth="3"
          />
          <rect x="44" y="13" width="32" height="8" rx="3" fill="#F4B41A" stroke="#154734" strokeWidth="2.5" />
          <path d="M38 56 H82 V96 C82 100 79 103 75 103 H45 C41 103 38 100 38 96 Z" fill="#FFFDF6" />
          <rect x="44" y="64" width="32" height="20" rx="5" fill="#154734" />
          <text x="60" y="77" textAnchor="middle" fill="#FCF9F2" fontSize="9" fontWeight="700">
            A2 MILK
          </text>
        </svg>
      )}

      {type === "curd" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <ellipse cx="60" cy="48" rx="36" ry="12" fill="#FFFDF6" stroke="#154734" strokeWidth="3" />
          <path
            d="M24 48 C24 88 38 104 60 104 C82 104 96 88 96 48"
            fill="#D97706"
            fillOpacity="0.22"
            stroke="#154734"
            strokeWidth="3"
          />
          <path d="M30 48 C44 55 76 55 90 48 C84 42 36 42 30 48 Z" fill="#FFFFFF" />
          <path d="M40 72 H80" stroke="#154734" strokeWidth="2.5" strokeDasharray="4 4" />
          <circle cx="60" cy="48" r="5" fill="#F4B41A" />
        </svg>
      )}

      {type === "paneer" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <rect x="26" y="42" width="44" height="44" rx="7" fill="#FFFFFF" stroke="#154734" strokeWidth="3" />
          <rect x="52" y="30" width="42" height="42" rx="7" fill="#FFFDF6" stroke="#154734" strokeWidth="3" />
          <rect x="44" y="56" width="42" height="36" rx="7" fill="#FCF9F2" stroke="#154734" strokeWidth="3" />
          <circle cx="88" cy="36" r="10" fill="#154734" />
          <path d="M84 36 L87 39 L93 33" fill="none" stroke="#F4B41A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}

      {type === "ghee" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <rect x="38" y="22" width="44" height="12" rx="4" fill="#154734" />
          <rect x="30" y="34" width="60" height="68" rx="14" fill="#FDE68A" stroke="#154734" strokeWidth="3" />
          <rect x="34" y="50" width="52" height="46" rx="10" fill="#F4B41A" />
          <rect x="40" y="58" width="40" height="24" rx="5" fill="#FFFFFF" stroke="#154734" strokeWidth="2" />
          <text x="60" y="73" textAnchor="middle" fill="#154734" fontSize="9" fontWeight="800">
            BILONA
          </text>
        </svg>
      )}

      {type === "butter" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <ellipse cx="60" cy="86" rx="44" ry="12" fill="#FFFFFF" stroke="#154734" strokeWidth="3" />
          <path d="M30 56 L66 42 L92 56 L92 78 L56 90 L30 78 Z" fill="#FDE08D" stroke="#154734" strokeWidth="3" strokeLinejoin="round" />
          <path d="M30 56 L56 68 L92 56" fill="none" stroke="#154734" strokeWidth="2.5" />
          <path d="M56 68 V90" stroke="#154734" strokeWidth="2.5" />
        </svg>
      )}

      {type === "cheese" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <path d="M22 72 L78 34 L98 54 L98 84 L22 84 Z" fill="#F7C948" stroke="#154734" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="52" cy="70" r="6" fill="#FDE68A" stroke="#154734" strokeWidth="2" />
          <circle cx="76" cy="64" r="5" fill="#FDE68A" stroke="#154734" strokeWidth="2" />
          <circle cx="84" cy="76" r="4" fill="#FDE68A" stroke="#154734" strokeWidth="2" />
        </svg>
      )}

      {type === "sweets" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <ellipse cx="60" cy="86" rx="42" ry="13" fill="#FFFFFF" stroke="#154734" strokeWidth="3" />
          <circle cx="44" cy="68" r="14" fill="#F4B41A" stroke="#154734" strokeWidth="2.5" />
          <circle cx="76" cy="68" r="14" fill="#FDE08D" stroke="#154734" strokeWidth="2.5" />
          <circle cx="60" cy="52" r="15" fill="#F7C948" stroke="#154734" strokeWidth="2.5" />
          <circle cx="60" cy="48" r="3.5" fill="#154734" />
        </svg>
      )}

      {type === "buttermilk" && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 drop-shadow-sm">
          <path d="M40 34 H80 L74 98 H46 Z" fill="#FFFFFF" stroke="#154734" strokeWidth="3" strokeLinejoin="round" />
          <path d="M43 52 H77 L73 94 H47 Z" fill="#FFFDF6" />
          <path d="M68 20 L60 44" stroke="#154734" strokeWidth="4" strokeLinecap="round" />
          <circle cx="56" cy="68" r="2.5" fill="#154734" />
          <circle cx="66" cy="76" r="2" fill="#154734" />
          <circle cx="58" cy="84" r="2" fill="#F4B41A" />
        </svg>
      )}
    </div>
  );
}
