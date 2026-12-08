# Signed-in startup recovery

Previously, a failed initial `/me` or snapshot read, or a failed application module import, rejected the startup promise and left only a generic error sentence. There was no working recovery action on that page.

Startup now retries a transient read once. The business client retains the actual failing request method, including a nested token refresh, so login, refresh and uncertain writes are never automatically repeated by startup recovery. Permissions and server authentication are unchanged.

A stale application module can request one fresh document within a five-minute session guard. The route, existing filters and callback fragment remain intact. Successful mounting removes only the internal reload marker. If storage is unavailable or the file remains unavailable, a native DOM recovery screen offers **Try again** and, for the native top-level portal, **Sign in again**. Signing in again invokes the existing local-session logout once; it does not reset the password or clear saved data. The isolated guide cannot invoke that native logout action.

Tests inject transient/persistent reads, unavailable production modules and uncertain refresh results. The browser cases cover desktop/mobile recovery, bounded reloads and reopening the original login portal. The production build is also tested with actual bundled module requests, rather than substituting a successful UI mount.

The reported administrator account was checked without resetting its password: Auth and all three authenticated startup routes succeeded during diagnosis. A definitive browser/network trace from the user's original failing session was unavailable, so the exact original failure is not asserted to be a password, cache or service fault.
