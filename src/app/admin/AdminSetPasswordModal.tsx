import React, { ReactElement, useEffect, useState } from 'react';
import { Button, Form, InputGroup, Modal } from 'react-bootstrap';

import { iAdminUser } from './iAdmin';

// Same rule as the server (MIN_PASSWORD_LENGTH in src/server/app_admin.ts).
const MIN_PASSWORD_LENGTH = 8;

// No look-alike characters (0/O, 1/l/I), since the admin reads this out or types it
// into an email by hand.
const PASSWORD_ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
	A random 14-character password from the browser's secure random source.

	Exported for tests. Rejection sampling keeps every character equally likely
	(a plain modulo would favour the first few letters).
*/
export function generate_password(length = 14): string {
	const out: string[] = [];
	const n = PASSWORD_ALPHABET.length;
	const limit = 256 - (256 % n);
	const bytes = new Uint8Array(1);

	while (out.length < length) {
		crypto.getRandomValues(bytes);
		if (bytes[0] < limit) out.push(PASSWORD_ALPHABET[bytes[0] % n]);
	}
	return out.join('');
}

interface AdminSetPasswordModalPropsType {
	// The user whose password is being set, or null when the dialog is closed.
	user: iAdminUser | null;
	onClose: () => void;
	// Resolves true when the server accepted it; the dialog then closes.
	onSave: (user: iAdminUser, password: string) => Promise<boolean>;
}

/**
	Dialog for setting a password account's password from the admin page.

	This replaces the self-service email reset (removed 2026-12). The admin types or
	generates a password and passes it to the user privately. The password is shown
	in plain text by default, because the admin has to read it back.
*/
export default function AdminSetPasswordModal(props: AdminSetPasswordModalPropsType): ReactElement {
	const [password, setPassword] = useState('');
	const [show, setShow] = useState(true);
	const [isSaving, setIsSaving] = useState(false);

	// Start clean every time the dialog opens for a (possibly different) user.
	useEffect(() => {
		setPassword('');
		setShow(true);
		setIsSaving(false);
	}, [props.user]);

	const too_short = password.length > 0 && password.length < MIN_PASSWORD_LENGTH;

	const handleSubmit = async (e: React.FormEvent): Promise<void> => {
		e.preventDefault();
		if (props.user === null || password.length < MIN_PASSWORD_LENGTH) return;

		setIsSaving(true);
		const ok = await props.onSave(props.user, password);
		setIsSaving(false);
		if (ok) props.onClose();
	};

	return (
		<Modal show={props.user !== null} onHide={props.onClose}>
			<Form onSubmit={handleSubmit}>
				<Modal.Header closeButton>
					<Modal.Title>Set password</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					<p>
						New password for <b>{props.user ? props.user.username : ''}</b>. Their old
						password stops working at once. Give them the new one privately.
					</p>
					<Form.Group>
						<Form.Label htmlFor='admin-set-password'>Password</Form.Label>
						<InputGroup>
							<Form.Control
								id='admin-set-password'
								name='new-password'
								type={show ? 'text' : 'password'}
								autoComplete='new-password'
								value={password}
								onChange={e => setPassword(e.target.value)}
								isInvalid={too_short}
								autoFocus
							/>
							<Button variant='outline-secondary' onClick={() => setShow(!show)}>
								{show ? 'Hide' : 'Show'}
							</Button>
							<Button variant='outline-secondary' onClick={() => { setPassword(generate_password()); setShow(true); }}>
								Generate
							</Button>
							<Form.Control.Feedback type='invalid'>
								At least {MIN_PASSWORD_LENGTH} characters.
							</Form.Control.Feedback>
						</InputGroup>
					</Form.Group>
				</Modal.Body>
				<Modal.Footer>
					<Button variant='secondary' onClick={props.onClose}>Cancel</Button>
					<Button type='submit' variant='primary'
						disabled={isSaving || password.length < MIN_PASSWORD_LENGTH}>
						{isSaving ? 'Saving...' : 'Set password'}
					</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
