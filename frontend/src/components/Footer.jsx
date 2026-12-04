import { Link } from "react-router-dom"
import { FiMail, FiMessageCircle } from "react-icons/fi"
import { services } from "../data/services"

const Footer = () => {
  return (
    <footer
      className="relative isolate mt-auto overflow-hidden bg-[#090909] px-4 pt-12 text-white sm:px-6 sm:pt-16"
      style={{ backgroundColor: "#090909" }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 -z-10 -translate-x-1/2 whitespace-nowrap text-[clamp(8rem,29vw,25rem)] font-black leading-[0.7] tracking-[-0.09em] text-white/[0.035]"
      >
        Maalmo
      </span>

      <div className="relative mx-auto max-w-6xl">
        <div className="grid gap-12 pb-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.85fr)] lg:gap-16 lg:pb-14">
          <div className="max-w-sm">
            <Link to="/" className="group inline-flex items-center">
              <span
                className="text-2xl font-extrabold tracking-[-0.04em] text-white transition-transform group-hover:-translate-y-0.5"
                aria-label="Maalmo"
              >
                Maal<span className="text-[#55c7a2]">mo</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-6 text-white/65">
              We design, build, and grow digital experiences for ambitious
              businesses.
            </p>
            <div className="mt-6 flex items-center gap-2">
              <a
                href="https://wa.me/252611434258"
                target="_blank"
                rel="noreferrer"
                aria-label="Contact Maalmo on WhatsApp"
                className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/65 transition-colors hover:border-[#55c7a2]/50 hover:bg-[#55c7a2]/10 hover:text-[#55c7a2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#55c7a2]"
              >
                <FiMessageCircle aria-hidden="true" className="size-4" />
              </a>
              <a
                href="mailto:braahim@gmail.com"
                aria-label="Email Maalmo"
                className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/65 transition-colors hover:border-[#55c7a2]/50 hover:bg-[#55c7a2]/10 hover:text-[#55c7a2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#55c7a2]"
              >
                <FiMail aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            <nav aria-label="Services">
              <h2 className="text-sm font-semibold text-white">Services</h2>
              <ul className="mt-4 space-y-3">
                {services.map(({ slug, title }) => (
                  <li key={slug}>
                    <Link
                      to={`/services/${slug}`}
                      className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]"
                    >
                      {title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Company">
              <h2 className="text-sm font-semibold text-white">Company</h2>
              <ul className="mt-4 space-y-3">
                <li>
                  <Link to="/about" className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]">
                    About us
                  </Link>
                </li>
                <li>
                  <Link to="/blogs" className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link to="/courses" className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]">
                    Courses
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]">
                    Join the community
                  </Link>
                </li>
              </ul>
            </nav>

            <div>
              <h2 className="text-sm font-semibold text-white">Get in touch</h2>
              <ul className="mt-4 space-y-3">
                <li>
                  <a href="mailto:braahim@gmail.com" className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]">
                    Email us
                  </a>
                </li>
                <li>
                  <a
                    href="https://wa.me/252611434258"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-white/60 transition-colors hover:text-[#55c7a2]"
                  >
                    WhatsApp
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Maalmo. All rights reserved.</p>
          <p>Thoughtfully built for your next big idea.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
