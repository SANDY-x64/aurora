import { describe, expect, it } from 'vitest';
import {
  validateEmail,
  validatePassword,
  validateUsername,
  validateVideoFile,
} from '../../src/utils/validation';
import {
  formatCompactNumber,
  formatFileSize,
  formatSessionTimer,
} from '../../src/utils/formatters';
import { MAX_VIDEO_UPLOAD_BYTES } from '../../src/constants/aurora';

describe('validation utilities', () => {
  it('validates email addresses accurately', () => {
    expect(validateEmail('')).toBeTruthy();
    expect(validateEmail('not-an-email')).toBeTruthy();
    expect(validateEmail('alex@aurora.app')).toBeNull();
  });

  it('validates usernames and password length', () => {
    expect(validateUsername('ab')).toBeTruthy();
    expect(validateUsername('bad name!')).toBeTruthy();
    expect(validateUsername('maya.chen_01')).toBeNull();

    expect(validatePassword('short')).toBeTruthy();
    expect(validatePassword('StrongPass123!')).toBeNull();
  });

  it('enforces allowed video MIME types and 50 MB size limit', () => {
    expect(validateVideoFile(null)).toBeNull();

    const badMime = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateVideoFile(badMime)).toMatch(/Unsupported file format/i);

    const validMp4 = new File(['video-bytes'], 'clip.mp4', { type: 'video/mp4' });
    expect(validateVideoFile(validMp4)).toBeNull();

    const oversized = {
      type: 'video/mp4',
      size: MAX_VIDEO_UPLOAD_BYTES + 1,
    } as File;
    expect(validateVideoFile(oversized)).toMatch(/50 MB/i);
  });
});

describe('formatters', () => {
  it('formats compact counts, timers, and file sizes', () => {
    expect(formatCompactNumber(950)).toBe('950');
    expect(formatCompactNumber(2400)).toBe('2.4K');
    expect(formatSessionTimer(905)).toBe('15:05');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.0 MB');
  });
});
