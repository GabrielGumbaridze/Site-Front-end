const defaultApiUrl = import.meta.env.DEV
	? "http://localhost:3000"
	: "https://myidea-back-end.vercel.app";
export const API_URL = (import.meta.env.VITE_API_URL || defaultApiUrl)
	.replace(/^VITE_API_URL=/, "")
	.replace(/\/$/, "");

export function getUserToken() {
	return window.localStorage.getItem("rotorlab-user-token");
}

export function saveUserSession(token, user) {
	window.localStorage.setItem("rotorlab-user-token", token);
	window.localStorage.setItem("rotorlab-user", JSON.stringify(user));
}

export function clearUserSession() {
	window.localStorage.removeItem("rotorlab-user-token");
	window.localStorage.removeItem("rotorlab-user");
}

export function getAdminToken() {
	return window.localStorage.getItem("rotorlab-admin-token");
}

export function saveAdminSession(token, user) {
	window.localStorage.setItem("rotorlab-admin-token", token);
	window.localStorage.setItem("rotorlab-admin-user", JSON.stringify(user));
}

export function clearAdminSession() {
	window.localStorage.removeItem("rotorlab-admin-token");
	window.localStorage.removeItem("rotorlab-admin-user");
}

export function authFetch(url, options = {}) {
	const headers = new Headers(options.headers || {});
	const token = getAdminToken();
	if (token) headers.set("Authorization", `Bearer ${token}`);
	return fetch(url, { ...options, headers });
}

export function userAuthFetch(url, options = {}) {
	const headers = new Headers(options.headers || {});
	const token = getUserToken();
	if (token) headers.set("Authorization", `Bearer ${token}`);
	return fetch(url, { ...options, headers });
}

export function queueCartItem(productId, quantity = 1) {
	window.localStorage.setItem("rotorlab-pending-cart-item", JSON.stringify({ productId, quantity }));
}

export async function syncPendingCartItem() {
	const pending = window.localStorage.getItem("rotorlab-pending-cart-item");
	if (!pending) return;
	const { productId, quantity } = JSON.parse(pending);
	const response = await userAuthFetch(`${API_URL}/api/cart/items`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ productId, quantity }),
	});
	const data = await response.json();
	if (!response.ok) throw new Error(data.message || "Could not add this part to your cart.");
	window.localStorage.removeItem("rotorlab-pending-cart-item");
}
