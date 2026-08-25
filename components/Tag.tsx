import React from 'react';
import { Sparkles } from 'lucide-react';

export type TagVariant = 'skillMidnight' | 'skillGray' | 'skillOutline' | 'strengthIndigo' | 'strengthOutline';

const VARIANT_CLASSES: Record<TagVariant, string> = {
  skillMidnight: 'px-3 py-1 bg-midnight-50 text-midnight-800 text-[10px] font-bold rounded-full uppercase tracking-tighter',
  skillGray: 'px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-sm font-medium',
  skillOutline: 'px-2.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full border border-gray-200',
  strengthIndigo: 'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100',
  strengthOutline: 'flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded text-xs font-medium text-gray-600',
};

interface TagProps {
  label: string;
  variant: TagVariant;
}

/** Small pill used for skills and AI-derived strengths. */
export const Tag: React.FC<TagProps> = ({ label, variant }) => (
  <span className={VARIANT_CLASSES[variant]}>{label}</span>
);

const STRENGTH_ICON_CLASSES: Record<'strengthIndigo' | 'strengthOutline', string> = {
  strengthIndigo: 'w-2.5 h-2.5 mr-1 text-indigo-500',
  strengthOutline: 'w-3 h-3 text-indigo-400',
};

interface StrengthTagsProps {
  strengths?: string[];
  variant: 'strengthIndigo' | 'strengthOutline';
  className?: string;
}

/** Renders a list of AI strengths, each prefixed with a sparkle icon. */
export const StrengthTags: React.FC<StrengthTagsProps> = ({ strengths, variant, className }) => (
  <div className={className}>
    {strengths?.map(tag => (
      <span key={tag} className={VARIANT_CLASSES[variant]}>
        <Sparkles className={STRENGTH_ICON_CLASSES[variant]} />
        {tag}
      </span>
    ))}
  </div>
);

interface TagListProps {
  labels: string[];
  variant: TagVariant;
  className?: string;
}

/** Renders a list of labels as tags inside a wrapping flex container. */
export const TagList: React.FC<TagListProps> = ({ labels, variant, className }) => (
  <div className={className}>
    {labels.map(label => (
      <Tag key={label} label={label} variant={variant} />
    ))}
  </div>
);
