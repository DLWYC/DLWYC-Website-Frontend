import { useState, useEffect } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { FaBars, FaTimes, FaChevronDown } from "react-icons/fa";

const links = [
  { name: "Home", to: "/" },
  {
    name: "About Us",
    to: "/about",
    children: [{ name: "Chaplaincy", to: "/about" }],
  },
  { name: "Event", to: "/events" },
  { name: "Gallery", to: "/gallery" },
  { name: "Contact Us", to: "/contact" },
];

function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 80);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isHome = location.pathname === "/";
  const isTransparent = isHome && !scrolled;

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isTransparent
          ? "backdrop-blur-lg bg-white/70"
          : "bg-white/95 backdrop-blur-xl shadow-sm"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 sm:gap-3 min-w-0"
          >
            <img
              src="/Logo1.svg"
              alt="DLWYC Logo"
              width={166}
              height={40}
              className="h-10 shrink-0 object-contain"
            />
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {links.map((link) =>
              link.children ? (
                <div key={link.name} className="relative group">
                  <Link
                    to={link.to}
                    className={`flex items-center gap-1 px-3 xl:px-4 py-2 text-sm transition-colors font-grotesk font-medium ${
                      isTransparent
                        ? "text-black/90 hover:text-black"
                        : "text-black hover:text-primary"
                    }`}
                  >
                    {link.name}
                    <FaChevronDown size={9} />
                  </Link>
                  <div className="pointer-events-none absolute left-0 top-full z-20 hidden min-w-[220px] rounded-3xl border border-slate-200 bg-white p-3 shadow-xl transition duration-200 group-hover:block group-hover:pointer-events-auto">
                    {link.children.map((child) => (
                      <Link
                        key={child.name}
                        to={child.to}
                        className="block rounded-2xl px-4 py-2 text-sm text-black hover:bg-slate-100 hover:text-primary transition-colors font-grotesk"
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Link
                  key={link.name}
                  to={link.to}
                  className={`px-3 xl:px-4 py-2 text-sm transition-colors font-grotesk font-medium ${
                    isTransparent
                      ? "text-black/90 hover:text-black"
                      : "text-black hover:text-primary"
                  }`}
                >
                  {link.name}
                </Link>
              ),
            )}
            <Link
              to="/login"
              className="ml-2 xl:ml-4 px-5 xl:px-6 py-2 xl:py-2.5 bg-blue-600 text-white text-sm font-bold rounded-full hover:bg-blue-500 transition-colors font-geom shrink-0"
            >
              Login
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center shrink-0 text-black"
          >
            {open ? <FaTimes size={20} /> : <FaBars size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200 max-h-[80vh] overflow-y-auto">
          <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-1">
            {links.map((link) => (
              <div key={link.name}>
                <Link
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className="block px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-black hover:text-primary transition-colors font-grotesk font-medium"
                >
                  {link.name}
                </Link>
                {link.children &&
                  link.children.map((child) => (
                    <Link
                      key={child.name}
                      to={child.to}
                      onClick={() => setOpen(false)}
                      className="block rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 pl-6 sm:pl-8 text-xs sm:text-sm text-black hover:bg-slate-100 hover:text-primary transition-colors font-grotesk"
                    >
                      {child.name}
                    </Link>
                  ))}
              </div>
            ))}
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="block rounded-full bg-blue-600 px-4 py-2.5 sm:py-3 text-center text-sm font-bold text-white hover:bg-blue-500 transition-colors font-geom mt-2"
            >
              Login
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
