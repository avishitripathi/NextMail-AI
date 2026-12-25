// Browser storage can be blocked, so every access is wrapped.
// Nothing secret is ever stored here: the session lives in an HTTP-only cookie.
const DRAFT_KEY = 'nextmail_prompt_draft';
const HINT_KEY = 'nextmail_signed_in';

const safely = (action, fallback) => {
    try {
        return action();
    } catch {
        return fallback;
    }
};

// What the visitor typed, so it survives the trip through signup
export const readDraft = () => safely(() => sessionStorage.getItem(DRAFT_KEY) || '', '');
export const saveDraft = (text) => safely(() => sessionStorage.setItem(DRAFT_KEY, text));
export const clearDraft = () => safely(() => sessionStorage.removeItem(DRAFT_KEY));

// "This browser was signed in": only used to avoid flashing the guest view on refresh
export const readSignedInHint = () => safely(() => localStorage.getItem(HINT_KEY) === '1', false);
export const setSignedInHint = (signedIn) =>
    safely(() => (signedIn ? localStorage.setItem(HINT_KEY, '1') : localStorage.removeItem(HINT_KEY)));
