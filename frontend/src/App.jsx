import { lazy, Suspense } from "react"
import AdminRoute from "./components/AdminRoute"
import Navbar from "./components/Navbar"
import Footer from "./components/Footer"
import { Navigate, Route, Routes } from "react-router-dom"
import About from "./pages/About"
import Blog from "./pages/Blog"
import BlogPost from "./pages/BlogPost"
import Contact from "./pages/Contact"
import CourseDetail from "./pages/CourseDetail"
import Courses from "./pages/Courses"
import CreatePost from "./pages/CreatePost"
import Dashboard from "./pages/Dashboard"
import EditPost from "./pages/EditPost"
import Home from "./pages/Home"
import PostList from "./pages/PostList"
import SignIn from "./pages/SignIn"
import SignUp from "./pages/SignUp"
import ServiceDetail from "./pages/ServiceDetail"

const Profile = lazy(() => import("./pages/Profile"))
const Team = lazy(() => import("./pages/Dashboard/Team"))
const AdminPosts = lazy(() => import("./pages/Dashboard/Posts"))
const AdminCourses = lazy(() => import("./pages/Dashboard/Courses"))
const AdminServices = lazy(() => import("./pages/Dashboard/Services"))
const MyCourses = lazy(() => import("./pages/MyCourses"))
const LearnCourse = lazy(() => import("./pages/LearnCourse"))
const AcceptInvitation = lazy(() => import("./pages/AcceptInvitation"))
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"))

const App = () => {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/blogs" element={<Blog />} />
          <Route path="/blogs/:id" element={<BlogPost />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:slug" element={<CourseDetail />} />
          <Route
            path="/payment/success"
            element={(
              <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Confirming payment...</main>}>
                <PaymentSuccess />
              </Suspense>
            )}
          />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin/users" element={<Navigate to="/admin/team" replace />} />
          <Route
            path="/admin/team"
            element={(
              <AdminRoute resource="roles" action="manage">
                <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading team tools...</main>}>
                  <Team />
                </Suspense>
              </AdminRoute>
            )}
          />
          <Route
            path="/admin/posts"
            element={(
              <AdminRoute>
                <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading admin tools...</main>}>
                  <AdminPosts />
                </Suspense>
              </AdminRoute>
            )}
          />
          <Route
            path="/admin/courses"
            element={(
              <AdminRoute resource="roles" action="manage">
                <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading course administration...</main>}>
                  <AdminCourses />
                </Suspense>
              </AdminRoute>
            )}
          />
          <Route
            path="/admin/services"
            element={(
              <AdminRoute resource="roles" action="manage">
                <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading service administration...</main>}>
                  <AdminServices />
                </Suspense>
              </AdminRoute>
            )}
          />
          <Route
            path="/my-courses"
            element={(
              <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading your courses...</main>}>
                <MyCourses />
              </Suspense>
            )}
          />
          <Route
            path="/learn/:slug"
            element={(
              <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading course lessons...</main>}>
                <LearnCourse />
              </Suspense>
            )}
          />
          <Route
            path="/profile"
            element={(
              <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading profile...</main>}>
                <Profile />
              </Suspense>
            )}
          />
          <Route
            path="/accept-invitation"
            element={(
              <Suspense fallback={<main className="px-4 py-10 text-sm text-slate-500">Loading invitation...</main>}>
                <AcceptInvitation />
              </Suspense>
            )}
          />
          <Route path="/posts" element={<PostList />} />
          <Route path="/create-post" element={<CreatePost />} />
          <Route path="/edit-post/:id" element={<EditPost />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Footer />
    </div>
  )
}

export default App

