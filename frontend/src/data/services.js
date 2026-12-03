import { FiCode, FiMonitor, FiPenTool, FiShare2 } from "react-icons/fi"

export const services = [
  {
    slug: "web-design",
    number: "01",
    category: "Design",
    icon: FiMonitor,
    title: "Web Design",
    description:
      "We design beautiful, modern, responsive, and user-friendly website interfaces that deliver excellent user experiences across all devices.",
    image: "/services/web-design.png",
    imageAlt: "Example of an icon-led services page and responsive card layout",
    introduction:
      "Your website should feel clear from the first click. We shape the structure, visual language, and interactions around the people you want to reach, so every screen feels considered and easy to use.",
    deliverables: [
      "Page structure and user journeys",
      "Responsive layouts for mobile, tablet, and desktop",
      "Typography, color, and visual direction",
      "Interactive prototypes and design handoff",
    ],
    outcome:
      "A distinctive, easy-to-navigate website design that makes your business feel trustworthy and helps visitors find their next step.",
  },
  {
    slug: "web-development",
    number: "02",
    category: "Development",
    icon: FiCode,
    title: "Web Development",
    description:
      "We build fast, secure, scalable, and fully functional websites and web applications using modern technologies.",
    image: "/services/web-development.png",
    imageAlt: "A creative workstation with website layouts displayed on several screens",
    introduction:
      "We turn the design into a reliable product. From a polished marketing site to a feature-rich web application, we build for real-world performance, accessibility, and straightforward future updates.",
    deliverables: [
      "Responsive, accessible frontend implementation",
      "Content management and API integrations",
      "Performance, security, and quality checks",
      "Deployment support and maintainable code",
    ],
    outcome:
      "A fast, dependable website or web app that works across devices and is ready to grow with your business.",
  },
  {
    slug: "logo-brand-design",
    number: "03",
    category: "Identity",
    icon: FiPenTool,
    title: "Logo & Brand Design",
    description:
      "We create unique logos and complete brand identities that communicate your business values, build recognition, and make your brand memorable.",
    image: "/services/brand-design.png",
    imageAlt: "A sample brand identity presented on stationery and packaging",
    introduction:
      "A memorable brand is more than a mark. We translate what makes your business different into a clear, consistent identity that feels right wherever customers meet you.",
    deliverables: [
      "Brand discovery and creative direction",
      "Custom logo and supporting variations",
      "Color palette and typography system",
      "Practical identity assets and usage guidance",
    ],
    outcome:
      "A recognizable brand system you can use consistently across your website, social channels, and everyday business materials.",
  },
  {
    slug: "social-media-marketing",
    number: "04",
    category: "Growth",
    icon: FiShare2,
    title: "Social Media Marketing",
    description:
      "We help businesses grow their online presence through creative content, social media management, marketing strategies, and audience engagement.",
    image: "/services/social-media.png",
    imageAlt: "A mobile social analytics dashboard surrounded by social platform symbols",
    imageFit: "contain",
    introduction:
      "Consistent social media creates a connection between your brand and the people you serve. We plan content around your goals, keep your channels active, and use performance insights to improve over time.",
    deliverables: [
      "Channel and audience strategy",
      "Content themes, calendar, and creative assets",
      "Publishing and day-to-day account management",
      "Community engagement and performance reporting",
    ],
    outcome:
      "A more consistent, purposeful social presence that builds awareness, encourages conversation, and supports business growth.",
  },
]
