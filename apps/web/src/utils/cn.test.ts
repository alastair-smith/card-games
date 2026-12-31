import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('keeps a text style beside a text colour', () => {
    expect(cn('text-body', 'text-muted')).toBe('text-body text-muted');
  });

  it('keeps the later of two text styles', () => {
    expect(cn('text-body', 'text-title')).toBe('text-title');
  });

  it('keeps a font beside a font weight', () => {
    expect(cn('font-display', 'font-bold')).toBe('font-display font-bold');
  });

  it('keeps the later of two fonts', () => {
    expect(cn('font-display', 'font-accent')).toBe('font-accent');
  });

  it('keeps the later of two spacings', () => {
    expect(cn('p-4', 'p-panel')).toBe('p-panel');
    expect(cn('gap-related', 'gap-2')).toBe('gap-2');
  });

  it('keeps the later of two icon sizes', () => {
    expect(cn('size-4', 'size-icon-large')).toBe('size-icon-large');
  });

  it('keeps the later of two corner radii', () => {
    expect(cn('rounded-md', 'rounded-control')).toBe('rounded-control');
  });

  it('keeps a border width beside a border colour', () => {
    expect(cn('border-thick', 'border-normal')).toBe(
      'border-thick border-normal',
    );
  });

  it('keeps the later of two border widths', () => {
    expect(cn('border-2', 'border-thin')).toBe('border-thin');
  });

  it('keeps the later of two layers', () => {
    expect(cn('z-50', 'z-overlay')).toBe('z-overlay');
  });

  it('keeps the later of two durations', () => {
    expect(cn('duration-300', 'duration-quick')).toBe('duration-quick');
  });

  it('keeps the later of two animations', () => {
    expect(cn('animate-spin', 'animate-pulse-bg')).toBe('animate-pulse-bg');
  });

  it('keeps the later of two shadows', () => {
    expect(cn('shadow-lg', 'shadow-floating')).toBe('shadow-floating');
    expect(cn('drop-shadow', 'drop-shadow-hard')).toBe('drop-shadow-hard');
  });
});
