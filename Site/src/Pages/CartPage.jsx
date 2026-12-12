import { useEffect, useState } from "react";
import "./MainPage.css";

export default function CartPage() {
	const [items, setItems] = useState(() => JSON.parse(localStorage.getItem("rotorlab-cart") || "[]"));
	const [checkoutMessage, setCheckoutMessage] = useState("");
	const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

	useEffect(() => {
		localStorage.setItem("rotorlab-cart", JSON.stringify(items));
	}, [items]);

	function changeQuantity(id, delta) {
		setItems((current) => current
			.map((item) => item._id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item)
			.filter((item) => item.quantity > 0));
	}

	function checkout() {
		const user = JSON.parse(localStorage.getItem("rotorlab-user") || "null");
		if (!user) {
			window.location.hash = "/account";
			return;
		}
		setCheckoutMessage("Checkout is ready for the next Stripe integration.");
	}

	return (
		<>
			<header className="main-header">
				<a className="logo-container" href="#/" aria-label="RotorLab home"><span className="logo">RL</span><span>RotorLab</span></a>
				<div className="header-spacer" />
			</header>
			<main className="cart-page">
				<h1>Cart</h1>
				{items.length === 0 ? (
					<div className="cart-empty"><h2>Log in to see your cart.</h2><a className="button button-dark" href="#/account">Log in</a></div>
				) : (
					<div className="cart-layout">
						<div className="cart-items">{items.map((item) => (
							<article className="cart-item" key={item._id}>
								<div><strong>{item.title || item.name}</strong><span>{item.brand}</span></div>
								<div className="quantity-control">
									<button type="button" onClick={() => changeQuantity(item._id, -1)}>−</button><span>{item.quantity}</span>
									<button type="button" onClick={() => changeQuantity(item._id, 1)}>+</button>
								</div>
								<strong>{(Number(item.price) * item.quantity).toFixed(2)} ₾</strong>
								<button className="cart-remove" type="button" onClick={() => setItems((current) => current.filter((entry) => entry._id !== item._id))}>Remove</button>
							</article>
						))}</div>
						<aside className="cart-summary"><span>Total</span><strong>{total.toFixed(2)} ₾</strong><button className="button button-primary" type="button" onClick={checkout}>Checkout</button>{checkoutMessage && <p className="account-message">{checkoutMessage}</p>}</aside>
					</div>
				)}
			</main>
		</>
	);
}
