import { useEffect, useState } from "react";
import { API_URL, getUserToken, syncPendingCartItem, userAuthFetch } from "../Admin/api";
import "./MainPage.css";

export default function CartPage() {
	const [cart, setCart] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [checkoutLoading, setCheckoutLoading] = useState(false);
	const items = cart?.items || [];

	useEffect(() => {
		let active = true;
		async function loadCart() {
			if (!getUserToken()) {
				setLoading(false);
				return;
			}
			try {
				await syncPendingCartItem();
				const response = await userAuthFetch(`${API_URL}/api/cart`);
				const data = await response.json();
				if (!response.ok) throw new Error(data.message || "Could not load your cart.");
				if (active) setCart(data);
			} catch (requestError) {
				if (active) setError(requestError.message || "Could not load your cart.");
			} finally {
				if (active) setLoading(false);
			}
		}
		loadCart();
		return () => { active = false; };
	}, []);

	async function changeQuantity(item, quantity) {
		setError("");
		try {
			const response = await userAuthFetch(`${API_URL}/api/cart/items/${item.productId}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ quantity }),
			});
			const data = await response.json();
			if (!response.ok) throw new Error(data.message || "Could not update your cart.");
			setCart(data);
		} catch (requestError) {
			setError(requestError.message || "Could not update your cart.");
		}
	}

	async function checkout() {
		if (!getUserToken()) {
			window.location.hash = "/account";
			return;
		}
		setCheckoutLoading(true);
		setError("");
		try {
			const response = await userAuthFetch(`${API_URL}/api/checkout/session`, { method: "POST" });
			const data = await response.json();
			if (!response.ok) throw new Error(data.message || "Could not start checkout.");
			if (!data.url) throw new Error("The server did not return a checkout URL.");
			window.location.assign(data.url);
		} catch (requestError) {
			setError(requestError.message || "Could not start checkout.");
			setCheckoutLoading(false);
		}
	}

	return (
		<>
			<header className="main-header">
				<a className="logo-container" href="#/" aria-label="RotorLab home"><span className="logo">RL</span><span>RotorLab</span></a>
				<div className="header-spacer" />
			</header>
			<main className="cart-page">
				<h1>Cart</h1>
				{error && <p className="store-message error" role="alert">{error}</p>}
				{loading ? <p className="store-message">Loading your cart...</p> : !getUserToken() ? (
					<div className="cart-empty"><h2>Log in to see your cart.</h2><a className="button button-dark" href="#/account">Log in</a></div>
				) : items.length === 0 ? (
					<div className="cart-empty"><h2>Your cart is empty.</h2><a className="button button-dark" href="#/">Shop parts</a></div>
				) : (
					<div className="cart-layout">
						<div className="cart-items">{items.map((item) => (
							<article className="cart-item" key={item.productId}>
								<div>
									<strong>{item.title}</strong>
									{item.priceChanged && <span>Price changed from {Number(item.addedPrice).toFixed(2)} ₾</span>}
									{item.problem && <span className="out-stock">{item.problem}</span>}
								</div>
								<div className="quantity-control">
									<button type="button" disabled={item.quantity <= 1} onClick={() => changeQuantity(item, item.quantity - 1)}>−</button><span>{item.quantity}</span>
									<button type="button" disabled={item.quantity >= 10} onClick={() => changeQuantity(item, item.quantity + 1)}>+</button>
								</div>
								<strong>{Number(item.lineTotal).toFixed(2)} ₾</strong>
								<button className="cart-remove" type="button" onClick={() => changeQuantity(item, 0)}>Remove</button>
							</article>
						))}</div>
						<aside className="cart-summary"><span>Total</span><strong>{Number(cart.total).toFixed(2)} ₾</strong><button className="button button-primary" type="button" disabled={!cart.canCheckout || checkoutLoading} onClick={checkout}>{checkoutLoading ? "Starting checkout..." : "Checkout"}</button>{!cart.canCheckout && <p className="account-message">Resolve unavailable items before checkout.</p>}</aside>
					</div>
				)}
			</main>
		</>
	);
}
