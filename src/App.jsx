import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import PublicLayout from "./components/layout/PublicLayout.jsx";
import ThemeLoader from "./components/layout/ThemeLoader.jsx";
import OfflineNotice from "./components/layout/OfflineNotice.jsx";
import Toaster from "./components/ui/Toaster.jsx";
import { useAuthStore } from "./store/authStore.js";
import { useRealtimeInvalidation } from "./lib/realtime.js";
import { ADMIN_PATH } from "./lib/config.js";

// Route-based code splitting. The admin bundle is lazy and never linked from the public site.
const CmsPage = lazy(() => import("./pages/CmsPage.jsx"));
const Shop = lazy(() => import("./pages/Shop.jsx"));
const ProductDetail = lazy(() => import("./pages/ProductDetail.jsx"));
const Collections = lazy(() =>
  import("./pages/Collections.jsx").then((m) => ({ default: m.Collections })),
);
const CollectionDetail = lazy(() =>
  import("./pages/Collections.jsx").then((m) => ({
    default: m.CollectionDetail,
  })),
);
const Contact = lazy(() => import("./pages/Contact.jsx"));
const Cart = lazy(() => import("./pages/Cart.jsx"));
const Checkout = lazy(() => import("./pages/Checkout.jsx"));
const OrderConfirmation = lazy(() => import("./pages/OrderConfirmation.jsx"));
const TrackOrder = lazy(() => import("./pages/TrackOrder.jsx"));
const Account = lazy(() => import("./pages/Account.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const ImageTest = lazy(() => import("./pages/ImageTest.jsx")); // temporary diagnostic page

const AdminGuard = lazy(() => import("./components/admin/AdminGuard.jsx"));
const AdminLayout = lazy(() => import("./components/admin/AdminLayout.jsx"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin.jsx"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard.jsx"));
const Orders = lazy(() => import("./pages/admin/Orders.jsx"));
const Products = lazy(() => import("./pages/admin/Products.jsx"));
const Taxonomy = lazy(() => import("./pages/admin/Taxonomy.jsx"));
const Inventory = lazy(() => import("./pages/admin/Inventory.jsx"));
const Customers = lazy(() => import("./pages/admin/Customers.jsx"));
const Discounts = lazy(() => import("./pages/admin/Discounts.jsx"));
const Delivery = lazy(() => import("./pages/admin/Delivery.jsx"));
const AnimationManager = lazy(
  () => import("./pages/admin/AnimationManager.jsx"),
);
const WebsiteEditor = lazy(() => import("./pages/admin/WebsiteEditor.jsx"));
const MediaLibrary = lazy(() => import("./pages/admin/MediaLibrary.jsx"));
const Messages = lazy(() => import("./pages/admin/Messages.jsx"));
const Reviews = lazy(() => import("./pages/admin/Reviews.jsx"));
const SettingsPage = lazy(() => import("./pages/admin/Settings.jsx"));
const Team = lazy(() => import("./pages/admin/Team.jsx"));
const ActivityLog = lazy(() => import("./pages/admin/ActivityLog.jsx"));

function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces on purpose: an effect must not return a value (some mobile browsers return one from scrollTo).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const init = useAuthStore((s) => s.init);
  useEffect(() => {
    init();
  }, [init]);
  useRealtimeInvalidation();

  return (
    <>
      <ThemeLoader />
      <OfflineNotice />
      <ScrollToTop />
      <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<CmsPage slug="home" />} />
            <Route path="shop" element={<Shop />} />
            <Route path="collections" element={<Collections />} />
            <Route path="collections/:slug" element={<CollectionDetail />} />
            <Route path="product/:slug" element={<ProductDetail />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order/confirmation" element={<OrderConfirmation />} />
            <Route path="track" element={<TrackOrder />} />
            <Route path="account" element={<Account />} />
            <Route path="contact" element={<Contact />} />
            <Route path="imgtest" element={<ImageTest />} />
            {/* about, faq, lookbook, shipping-returns, privacy, terms ... all come from the database */}
            <Route path=":slug" element={<CmsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path={`${ADMIN_PATH}/login`} element={<AdminLogin />} />
          <Route path={ADMIN_PATH} element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              {/* staff-level pages */}
              <Route path="orders" element={<Orders />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="messages" element={<Messages />} />
              {/* admin/owner pages */}
              <Route element={<AdminGuard roles={["admin", "owner"]} />}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<Products />} />
                <Route path="categories" element={<Taxonomy />} />
                <Route path="customers" element={<Customers />} />
                <Route path="discounts" element={<Discounts />} />
                <Route path="delivery" element={<Delivery />} />
                <Route path="animation" element={<AnimationManager />} />
                <Route path="editor" element={<WebsiteEditor />} />
                <Route path="media" element={<MediaLibrary />} />
                <Route path="reviews" element={<Reviews />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="activity" element={<ActivityLog />} />
              </Route>
              <Route element={<AdminGuard roles={["owner"]} />}>
                <Route path="team" element={<Team />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
