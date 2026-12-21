import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Heart, Menu, ShoppingBag, User, X } from "lucide-react";
import { useCartStore } from "../../store/cartStore.js";
import { useNav, useSettings } from "../../hooks/useData.js";

const FALLBACK = [
  { id: "a", label: "Shop", href: "/shop" },
  { id: "b", label: "Collections", href: "/collections" },
  { id: "c", label: "Lookbook", href: "/lookbook" },
  { id: "d", label: "Our Story", href: "/about" },
  { id: "e", label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const count = useCartStore((s) => s.items.reduce((n, x) => n + x.qty, 0));
  const open = useCartStore((s) => s.open);
  const { data: nav = [] } = useNav();
  const { data: settings } = useSettings();
  const links = nav.filter((n) => n.area === "header");
  const items = links.length ? links : FALLBACK;
  const brand = settings?.brand?.name || "3TN";
  const logo = settings?.brand?.logo;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  // Translucent over the home hero, solid after scrolling or on inner pages.
  const solid = scrolled || pathname !== "/" || menu;

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-500 ease-luxe ${solid ? "bg-white/95 shadow-[0_1px_0_rgba(17,24,59,0.08)] backdrop-blur" : "bg-white/10 backdrop-blur-sm"} text-navy-800`}
    >
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8"
        aria-label="Main"
      >
        <Link
          to="/"
          className="font-display text-2xl font-extrabold tracking-[0.18em]"
          aria-label={`${brand} home`}
        >
          {logo ? (
            <img
              src={logo}
              alt={brand}
              height="32"
              fetchPriority="high"
              decoding="async"
              className="h-8 w-auto"
            />
          ) : (
            brand
          )}
        </Link>
        <ul className="hidden items-center gap-9 md:flex">
          {items.map((l) => (
            <li key={l.id}>
              <NavLink
                to={l.href}
                className={({ isActive }) =>
                  `border-b pb-1 text-xs font-semibold uppercase tracking-[0.2em] transition ${isActive ? "border-brand-blue text-brand-blue" : "border-transparent hover:border-navy-800/40"}`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <Link to="/account" aria-label="Account" className="p-2">
            <User size={19} />
          </Link>
          <Link
            to="/account"
            aria-label="Wishlist"
            className="hidden p-2 sm:block"
          >
            <Heart size={19} />
          </Link>
          <button
            onClick={open}
            aria-label={`Open bag, ${count} items`}
            className="relative p-2"
          >
            <ShoppingBag size={19} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-blue text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </button>
          <Link
            to="/shop"
            className="btn-primary ml-2 hidden !py-2 md:inline-flex"
          >
            Shop
          </Link>
          <button
            className="p-2 md:hidden"
            onClick={() => setMenu((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menu}
          >
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>
      {menu && (
        <ul className="border-t border-navy-800/10 bg-white px-5 pb-6 pt-2 md:hidden">
          {items.map((l) => (
            <li key={l.id}>
              <NavLink
                to={l.href}
                className="block py-3 text-sm font-semibold uppercase tracking-[0.2em]"
              >
                {l.label}
              </NavLink>
            </li>
          ))}
          <li>
            <NavLink
              to="/track"
              className="block py-3 text-sm font-semibold uppercase tracking-[0.2em]"
            >
              Track order
            </NavLink>
          </li>
        </ul>
      )}
    </header>
  );
}
