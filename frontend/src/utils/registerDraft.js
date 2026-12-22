const MEMORY_DRAFT = {
  password: '',
  confirmPassword: '',
};

const STORAGE_KEY = 'autoz_reg_draft';

export function getRegisterDraft() {
  let stored = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    stored = {};
  }

  return {
    name: stored.name || '',
    shopName: stored.shopName || '',
    email: stored.email || '',
    phone: stored.phone || '',
    hasReadTerms: Boolean(stored.hasReadTerms),
    agreedTerms: Boolean(stored.agreedTerms),
    password: MEMORY_DRAFT.password || '',
    confirmPassword: MEMORY_DRAFT.confirmPassword || '',
  };
}

export function setRegisterDraft(next = {}) {
  if (typeof next.password === 'string') {
    MEMORY_DRAFT.password = next.password;
  }
  if (typeof next.confirmPassword === 'string') {
    MEMORY_DRAFT.confirmPassword = next.confirmPassword;
  }

  try {
    const existing = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: next.name ?? existing.name ?? '',
        shopName: next.shopName ?? existing.shopName ?? '',
        email: next.email ?? existing.email ?? '',
        phone: next.phone ?? existing.phone ?? '',
        hasReadTerms:
          typeof next.hasReadTerms === 'boolean'
            ? next.hasReadTerms
            : Boolean(existing.hasReadTerms),
        agreedTerms:
          typeof next.agreedTerms === 'boolean'
            ? next.agreedTerms
            : Boolean(existing.agreedTerms),
      })
    );
  } catch {
    // ignore storage failures
  }
}

export function clearRegisterDraft() {
  MEMORY_DRAFT.password = '';
  MEMORY_DRAFT.confirmPassword = '';
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
}
