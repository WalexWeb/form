import { atom } from 'jotai';

const getInitialAdminAccess = () => {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem('adminAccess') === 'true';
};

export const adminAccessAtom = atom<boolean>(getInitialAdminAccess());
export const adminAccessWriteAtom = atom(
  null,
  (_get, set, update: boolean) => {
    set(adminAccessAtom, update);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('adminAccess', String(update));
    }
  },
);