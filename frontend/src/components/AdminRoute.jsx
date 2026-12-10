import { Navigate } from "react-router-dom"
import { useSelector } from "react-redux"
import { selectCurrentUser } from "../redux/UserSlice"
import { hasPermission } from "../utils/permissions"

const AdminRoute = ({ children, resource = "blogs", action = "read" }) => {
  const user = useSelector(selectCurrentUser)

  if (!user) return <Navigate to="/signin" replace />
  if (!hasPermission(user, resource, action)) return <Navigate to="/dashboard" replace />

  return children
}

export default AdminRoute
