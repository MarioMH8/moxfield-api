import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { NotificationFeedOptions, NotificationPage, UnreadNotificationCountType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Query from '../query';

class NotificationsApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Lists the signed-in account's notifications (`GET /notifications`).
	 * Requires `auth`.
	 */
	async list(options: NotificationFeedOptions = {}): Promise<NotificationPage> {
		this.requireSession('list');
		const parameters = new URLSearchParams();
		if (options.limit !== undefined) {
			parameters.set('limit', String(options.limit));
		}
		Query.optional(parameters, 'action', options.action);
		Query.optional(parameters, 'timestamp', options.timestamp);
		this.reader.validateInput('notificationsList', { options });

		return this.reader.json(
			'notificationsList',
			Query.withParameters(`${API_BASE_URL}/notifications`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Reads the unread notification count (`GET /notifications/unread-count`).
	 * Requires `auth`.
	 */
	async unreadCount(): Promise<UnreadNotificationCountType> {
		this.requireSession('unreadCount');

		return this.reader.json('notificationsUnreadCount', `${API_BASE_URL}/notifications/unread-count`, {
			method: 'GET',
		});
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`notifications.${method}() needs a session`);
		}
	}
}

export default NotificationsApi;
