const PREFIX = "intro-seen:";

// Storage throws when the visitor blocks site data; intros then just play.

/** Whether this browser session has already played the intro, in this `version` of it. */
export function hasSeenIntro(name: string, version = "1") {
    try {
        return sessionStorage.getItem(PREFIX + name) === version;
    } catch {
        return false;
    }
}

export function markIntroSeen(name: string, version = "1") {
    try {
        sessionStorage.setItem(PREFIX + name, version);
    } catch {}
}
