import { UnauthenticatedMoxfieldError } from '@lib/moxfield-api';

/**
 * Authenticated MCP tools refuse to run when the server started without an auth
 * file, so they fail before making an anonymous request (and the message says
 * how to configure the session).
 */
class AuthGuard {
	static require(hasAuth: boolean, toolName: string): void {
		if (!hasAuth) {
			throw new UnauthenticatedMoxfieldError(
				`${toolName} requires a Moxfield session; configure the MCP auth file with MOXFIELD_AUTH_FILE or --auth-file`
			);
		}
	}
}

export default AuthGuard;
