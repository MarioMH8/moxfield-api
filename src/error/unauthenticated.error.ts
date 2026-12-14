import MoxfieldError from './moxfield.error';

/**
 * Moxfield rejected the request because there is no usable session: the request
 * carried no credentials, the access token expired, or the refresh token was
 * rejected.
 */
export default class UnauthenticatedMoxfieldError extends MoxfieldError {
	constructor(message?: string) {
		super(401, message);
	}
}
