// In memory rather than sessionStorage so that a refresh replays the intros.
const seen = new Map<string, string>();

/** Whether the intro has already played since the site loaded, in this `version` of it. */
export const hasSeenIntro = (name: string, version = "1") => seen.get(name) === version;

export const markIntroSeen = (name: string, version = "1") => {
    seen.set(name, version);
};
