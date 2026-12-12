import AdminPage from "./Admin/AdminPage";
import Home from "./Pages/MainPage";
import ProductPage from "./Pages/ProductPage";
import AccountPage from "./Pages/AccountPage";
import CartPage from "./Pages/CartPage";
import { useEffect, useState } from "react";

const App = () => {
	const [route, setRoute] = useState(window.location.hash.slice(1) || "/");

	useEffect(() => {
		const onHashChange = () => {
			setRoute(window.location.hash.slice(1) || "/");
			window.scrollTo({ top: 0, behavior: "instant" });
		};
		window.addEventListener("hashchange", onHashChange);
		return () => window.removeEventListener("hashchange", onHashChange);
	}, []);

	if (route === "/admin" || route.startsWith("/admin/")) return <AdminPage />;
	if (route === "/account") return <AccountPage />;
	if (route === "/cart") return <CartPage />;
	const productRoute = route.match(/^\/part\/([^/]+)$/);
	if (productRoute) return <ProductPage productId={productRoute[1]} />;
	return <Home />;
}

export default App;