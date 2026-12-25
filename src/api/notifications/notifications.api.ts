import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	NotificationFeedOptions,
	NotificationPage,
	NotificationPreferenceType,
	UnreadNotificationCountType,
} from '../../schemas/types';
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
	 * Marks every notification as read (`POST /notifications/mark-as-read/all`).
	 * Requires `auth`.
	 */
	async markAllRead(): Promise<void> {
		this.requireSession('markAllRead');
		this.reader.validateInput('notificationsMarkAllRead', {});

		await this.reader.empty('notificationsMarkAllRead', `${API_BASE_URL}/notifications/mark-as-read/all`, {
			method: 'POST',
		});
	}

	/**
	 * Saves the account notification preferences (`PUT /v1/notifications/preferences`).
	 * Requires `auth`.
	 */
	async setPreferences(preferences: NotificationPreferenceType): Promise<void> {
		this.requireSession('setPreferences');
		this.reader.validateInput('notificationsSetPreferences', { preferences });

		await this.reader.empty('notificationsSetPreferences', `${API_BASE_URL}/v1/notifications/preferences`, {
			body: JSON.stringify(preferences),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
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
