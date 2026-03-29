import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import StorageService from '../storage.js';
import App from '../App.jsx';

// Helper: make localStorage throw on every access
function mockLocalStorageUnavailable() {
  const error = new DOMException('QuotaExceededError');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw error; });
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw error; });
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw error; });
}

describe('StorageService', () => {
  describe('isAvailable()', () => {
    it('returns true when localStorage is accessible', () => {
      expect(StorageService.isAvailable()).toBe(true);
    });

    it('returns false when localStorage throws on setItem', () => {
      mockLocalStorageUnavailable();
      expect(StorageService.isAvailable()).toBe(false);
    });
  });

  describe('get()', () => {
    it('returns null for a missing key', () => {
      expect(StorageService.get('nonexistent')).toBeNull();
    });

    it('returns the stored value after set()', () => {
      StorageService.set('test_key', { foo: 'bar' });
      expect(StorageService.get('test_key')).toEqual({ foo: 'bar' });
    });

    it('returns null when localStorage throws', () => {
      mockLocalStorageUnavailable();
      expect(StorageService.get('any_key')).toBeNull();
    });
  });

  describe('set()', () => {
    it('persists a value that can be retrieved', () => {
      StorageService.set('num', 42);
      expect(StorageService.get('num')).toBe(42);
    });

    it('does not throw when localStorage is unavailable', () => {
      mockLocalStorageUnavailable();
      expect(() => StorageService.set('k', 'v')).not.toThrow();
    });
  });

  describe('remove()', () => {
    it('removes a previously stored key', () => {
      StorageService.set('to_remove', 'value');
      StorageService.remove('to_remove');
      expect(StorageService.get('to_remove')).toBeNull();
    });

    it('does not throw when localStorage is unavailable', () => {
      mockLocalStorageUnavailable();
      expect(() => StorageService.remove('k')).not.toThrow();
    });
  });
});

describe('App — storage unavailability banner', () => {
  it('shows the storage-unavailable banner when StorageService.isAvailable() returns false', () => {
    // Mock isAvailable to return false
    vi.spyOn(StorageService, 'isAvailable').mockReturnValue(false);

    render(<App />);

    const banner = screen.getByTestId('storage-banner');
    expect(banner).toBeTruthy();
    expect(banner.textContent).toMatch(/storage unavailable/i);
  });

  it('does not show the banner when storage is available', () => {
    // Default: storage is available
    render(<App />);

    const banner = screen.queryByTestId('storage-banner');
    expect(banner).toBeNull();
  });
});
