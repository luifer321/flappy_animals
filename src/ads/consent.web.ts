import type { ConsentAdapter } from './types';

export const nativeConsentAdapter: ConsentAdapter = {
  async prepare() {
    return false;
  },
};
