import React from 'react';

const VARIANT_TAGS = {
  display: 'h1',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  'body-lg': 'p',
  body: 'p',
  'body-sm': 'p',
  caption: 'span',
  label: 'label',
};

const COLOR_VALUES = [
  'primary',
  'secondary',
  'muted',
  'disabled',
  'inverse',
  'danger',
  'success',
  'warning',
  'info',
];

/**
 * Typography — renders text using the centralized design tokens.
 *
 * @param {string} variant  One of: display|h1|h2|h3|h4|body-lg|body|body-sm|caption|label
 * @param {string} as       Override the rendered HTML tag (defaults per variant).
 * @param {string} color    Optional text color token: primary|secondary|muted|
 *                          disabled|inverse|danger|success|warning|info
 * @param {string} className Extra class names.
 */
export default function Typography({
  variant = 'body',
  as,
  color,
  className = '',
  children,
  ...rest
}) {
  const Tag = as || VARIANT_TAGS[variant] || 'p';

  const classes = [
    'text-' + variant,
    color && COLOR_VALUES.includes(color) ? 'text-' + color : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
