// When Vercel regenerates the ISR-cached home page it renders it under the
// route's on-disk name, so usePathname() reports "/index" instead of "/" and the
// cached HTML ships with no tab highlighted until the client navigates.
export const normalizePath = (pathname: string) => {
    const path = pathname.replace(/\/index$/, "").replace(/(.)\/$/, "$1");
    return path === "" ? "/" : path;
};
