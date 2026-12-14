import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
afterEach(() => cleanup());

// jsdom has no object URLs; the backup download only needs a URL string.
URL.createObjectURL = () => 'blob:test';
URL.revokeObjectURL = () => {};
HTMLAnchorElement.prototype.click = function () {};
