import {
  FiBarChart2,
  FiBookOpen,
  FiCode,
  FiCpu,
  FiTrendingUp,
  FiMonitor,
  FiPenTool,
} from "react-icons/fi"

export const courseCategories = [
  {
    slug: "artificial-intelligence",
    name: "Artificial Intelligence",
    icon: FiCpu,
    theme: {
      background: "bg-[#eaf4fb]",
      foreground: "text-[#086288]",
      glow: "bg-[#97d7ff]/50",
    },
    courses: [
      { slug: "introduction-to-artificial-intelligence", title: "Introduction to Artificial Intelligence", description: "Understand what AI is, where it is used, and the ideas behind today's intelligent tools.", level: "Beginner", duration: "3 weeks", priceUsd: 39, featured: true },
      { slug: "generative-ai-and-ai-tools", title: "Generative AI & AI Tools", description: "Explore generative AI and learn practical ways to use modern AI tools in your work.", level: "Beginner", duration: "2 weeks", priceUsd: 29 },
      { slug: "prompt-engineering", title: "Prompt Engineering", description: "Write clearer prompts, refine results, and build repeatable workflows with AI assistants.", level: "Beginner", duration: "2 weeks", priceUsd: 29 },
      { slug: "machine-learning-fundamentals", title: "Machine Learning Fundamentals", description: "Learn core machine-learning concepts, common model types, and how training data is used.", level: "Intermediate", duration: "6 weeks", priceUsd: 89 },
      { slug: "ai-automation", title: "AI Automation", description: "Discover how to combine AI tools and automation to simplify everyday digital tasks.", level: "Intermediate", duration: "4 weeks", priceUsd: 69 },
    ],
  },
  {
    slug: "python-programming",
    name: "Python Programming",
    icon: FiCode,
    theme: {
      background: "bg-[#edf5ee]",
      foreground: "text-[#287454]",
      glow: "bg-[#b8e3c5]/60",
    },
    courses: [
      { slug: "python-for-beginners", title: "Python for Beginners", description: "Start writing Python and build confidence with variables, decisions, loops, and functions.", level: "Beginner", duration: "4 weeks", priceUsd: 49, featured: true },
      { slug: "python-fundamentals", title: "Python Fundamentals", description: "Strengthen your Python foundation with practical exercises and reusable code.", level: "Beginner", duration: "4 weeks", priceUsd: 49 },
      { slug: "object-oriented-programming", title: "Object-Oriented Programming", description: "Organize Python programs using classes, objects, inheritance, and composition.", level: "Intermediate", duration: "4 weeks", priceUsd: 59 },
      { slug: "python-for-data-science", title: "Python for Data Science", description: "Use Python as a starting point for exploring, preparing, and analyzing datasets.", level: "Intermediate", duration: "6 weeks", priceUsd: 89 },
      { slug: "python-automation", title: "Python Automation", description: "Use Python scripts to handle repetitive tasks and streamline common workflows.", level: "Intermediate", duration: "4 weeks", priceUsd: 69 },
    ],
  },
  {
    slug: "web-development",
    name: "Web Development",
    icon: FiMonitor,
    theme: {
      background: "bg-[#f0effb]",
      foreground: "text-[#6256a8]",
      glow: "bg-[#d0c9f5]/70",
    },
    courses: [
      { slug: "html-and-css", title: "HTML & CSS", description: "Build the structure and visual style of responsive web pages with HTML and CSS.", level: "Beginner", duration: "4 weeks", priceUsd: 49, featured: true },
      { slug: "javascript", title: "JavaScript", description: "Add interactive behavior to websites while learning modern JavaScript essentials.", level: "Beginner", duration: "5 weeks", priceUsd: 69 },
      { slug: "react-js", title: "React.js", description: "Create component-based user interfaces and learn the core patterns used in React apps.", level: "Intermediate", duration: "5 weeks", priceUsd: 89 },
      { slug: "node-js-and-express-js", title: "Node.js & Express.js", description: "Build server-side applications and APIs with Node.js and the Express framework.", level: "Intermediate", duration: "5 weeks", priceUsd: 89 },
      { slug: "full-stack-development", title: "Full-Stack Development", description: "Connect frontend and backend concepts to build complete web application projects.", level: "Advanced", duration: "8 weeks", priceUsd: 129 },
    ],
  },
  {
    slug: "data-science",
    name: "Data Science",
    icon: FiBarChart2,
    theme: {
      background: "bg-[#fff4e8]",
      foreground: "text-[#ad6224]",
      glow: "bg-[#f8d7b1]/70",
    },
    courses: [
      { slug: "introduction-to-data-science", title: "Introduction to Data Science", description: "Discover how data is collected, prepared, explored, and used to answer questions.", level: "Beginner", duration: "4 weeks", priceUsd: 49, featured: true },
      { slug: "numpy-and-pandas", title: "NumPy & Pandas", description: "Work with structured data using two widely used Python data libraries.", level: "Intermediate", duration: "4 weeks", priceUsd: 69 },
      { slug: "data-analysis", title: "Data Analysis", description: "Practice asking useful questions, inspecting datasets, and communicating findings.", level: "Intermediate", duration: "5 weeks", priceUsd: 79 },
      { slug: "data-visualization", title: "Data Visualization", description: "Turn data into clear charts and visual explanations that support better decisions.", level: "Intermediate", duration: "4 weeks", priceUsd: 69 },
      { slug: "sql-and-databases", title: "SQL & Databases", description: "Learn how relational databases are organized and query data with SQL.", level: "Beginner", duration: "4 weeks", priceUsd: 59 },
    ],
  },
  {
    slug: "ui-ux-and-graphic-design",
    name: "UI/UX & Graphic Design",
    icon: FiPenTool,
    theme: {
      background: "bg-[#fceef3]",
      foreground: "text-[#a54c72]",
      glow: "bg-[#f3c8d8]/70",
    },
    courses: [
      { slug: "ui-ux-design-fundamentals", title: "UI/UX Design Fundamentals", description: "Learn the foundations of user-focused design, layout, hierarchy, and usability.", level: "Beginner", duration: "3 weeks", priceUsd: 49, featured: true },
      { slug: "figma", title: "Figma", description: "Get comfortable creating interface layouts, reusable components, and prototypes in Figma.", level: "Beginner", duration: "3 weeks", priceUsd: 39 },
      { slug: "website-interface-design", title: "Website Interface Design", description: "Plan and design polished website interfaces with consistent responsive patterns.", level: "Intermediate", duration: "4 weeks", priceUsd: 69 },
      { slug: "logo-and-brand-identity", title: "Logo & Brand Identity", description: "Explore the design process behind a memorable logo and a consistent brand identity.", level: "Intermediate", duration: "4 weeks", priceUsd: 69 },
      { slug: "graphic-design-fundamentals", title: "Graphic Design Fundamentals", description: "Build practical visual design skills with typography, color, composition, and imagery.", level: "Beginner", duration: "4 weeks", priceUsd: 49 },
    ],
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    icon: FiTrendingUp,
    theme: {
      background: "bg-[#eaf5f3]",
      foreground: "text-[#26796d]",
      glow: "bg-[#b9e5db]/70",
    },
    courses: [
      { slug: "social-media-marketing", title: "Social Media Marketing", description: "Plan useful social content and learn how to engage an audience across platforms.", level: "Beginner", duration: "3 weeks", priceUsd: 49, featured: true },
      { slug: "content-creation", title: "Content Creation", description: "Develop content ideas and create clear, audience-focused digital content.", level: "Beginner", duration: "3 weeks", priceUsd: 39 },
      { slug: "seo-fundamentals", title: "SEO Fundamentals", description: "Understand how search engines work and learn foundational website optimization.", level: "Beginner", duration: "3 weeks", priceUsd: 49 },
      { slug: "digital-branding", title: "Digital Branding", description: "Shape a consistent brand presence across websites, social channels, and campaigns.", level: "Intermediate", duration: "4 weeks", priceUsd: 59 },
      { slug: "marketing-strategies", title: "Marketing Strategies", description: "Connect audience research, clear goals, and campaign planning into a digital strategy.", level: "Advanced", duration: "6 weeks", priceUsd: 99 },
    ],
  },
]

export const courses = courseCategories.flatMap((category) =>
  category.courses.map((course) => ({
    ...course,
    category: category.name,
    categorySlug: category.slug,
    categoryIcon: category.icon,
    theme: category.theme,
  })),
)

export const decorateCourse = (course) => {
  const category = courseCategories.find((item) =>
    item.slug === course.categorySlug || item.name === course.category,
  )

  return {
    ...course,
    categorySlug: course.categorySlug || category?.slug || "other",
    categoryIcon: category?.icon || FiBookOpen,
    theme: category?.theme || {
      background: "bg-[#eaf4fb]",
      foreground: "text-[#086288]",
      glow: "bg-[#97d7ff]/50",
    },
  }
}
