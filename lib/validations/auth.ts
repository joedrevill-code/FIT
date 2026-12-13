export const normalizeUsername = (name: string) => name.trim().toLowerCase();
export const validUsername = (name: string) => /^[a-z0-9_]{3,24}$/.test(name);
export const internalIdentifier = (name: string) => `${normalizeUsername(name)}@fittrack.invalid`;
